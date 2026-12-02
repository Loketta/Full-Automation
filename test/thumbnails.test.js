import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { ThumbnailService, thumbnailTimestamps, THUMBNAIL_MAX_BYTES } from "../src/thumbnails.js";
import { SpawnProcessRunner } from "../src/video.js";
import { createApp } from "../src/app.js";
import { once } from "node:events";

test("frame selection prefers the verified loop midpoint or a bounded early fallback", () => {
  assert.equal(thumbnailTimestamps(240, 12)[0], 6);
  assert.equal(thumbnailTimestamps(120)[0], 3);
  assert.ok(thumbnailTimestamps(0.04, 20).every((time) => time >= 0 && time < 0.04));
  assert.equal(thumbnailTimestamps(0.04, 20).at(-1), 0);
  assert.throws(() => thumbnailTimestamps(Infinity), /duration/);
});

test("real thumbnails recover from early black frames, preserve aspect ratio, and verify persistent associations", { timeout: 30_000 }, async (t) => {
  const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
  const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
  const runner = new SpawnProcessRunner();
  try { await runner.check(ffmpeg); await runner.check(ffprobe); }
  catch {
    if (process.env.REQUIRE_FFMPEG_INTEGRATION === "1") assert.fail("FFmpeg and FFprobe are required in CI");
    t.skip("FFmpeg and FFprobe are unavailable");
    return;
  }
  const root = await mkdtemp(path.join(process.cwd(), ".test-tmp-thumbnails-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = { filename: "fixture.mp4", path: path.join(root, "fixture.mp4"), duration: 2, fingerprint: "verified-fixture" };
  const png = path.join(root, "portrait.png");
  await runner.capture(ffmpeg, ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=90x160:rate=25:duration=2",
    "-vf", "drawbox=color=black:t=fill:enable='lt(t,0.4)'", "-c:v", "libx264", "-pix_fmt", "yuv420p", source.path]);
  await runner.capture(ffmpeg, ["-v", "error", "-f", "lavfi", "-i", "testsrc2=size=90x160", "-frames:v", "1", "-threads", "1", "-update", "1", png]);
  const service = new ThumbnailService(root, { ffmpeg, ffprobe });
  await service.initialize();
  const initial = await service.ensure(source, 0.6);
  assert.equal(initial.timestamp, 0.45);
  assert.equal(initial.width, 1280);
  assert.equal(initial.height, 720);
  assert.equal(initial.format, "jpeg");
  assert.ok(initial.size < THUMBNAIL_MAX_BYTES);
  const still = path.join(service.directory, `${initial.id}.jpg`);
  const left = await runner.capture(ffmpeg, ["-v", "error", "-i", still, "-vf", "crop=64:64:0:0,signalstats,metadata=print:file=-", "-f", "null", "-"]);
  assert.ok(Number(/YAVG=([\d.]+)/.exec(left.stdout)?.[1]) < 24, "portrait sources are padded");
  assert.equal((await service.ensure(source)).id, initial.id);
  const restarted = new ThumbnailService(root, { ffmpeg, ffprobe });
  await restarted.initialize();
  assert.equal((await restarted.current(source)).id, initial.id);
  const freshId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const ids = [initial.id, freshId];
  const collision = new ThumbnailService(root, { ffmpeg, ffprobe, randomUUID: () => ids.shift() });
  await collision.initialize();
  assert.equal((await collision.generate(source, { timestamp: 1 })).id, freshId);
  assert.equal((await restarted.current(source)).id, initial.id);
  assert.equal(await restarted.current({ ...source, fingerprint: "replaced" }), undefined);
  await assert.rejects(restarted.read("../anything"), /identifier/);
  await assert.rejects(restarted.generate(source, { timestamp: 2 }), /timestamp/);
  await assert.rejects(restarted.generate(source, { timestamp: 0.1 }), /usable frame/);
  await assert.rejects(restarted.generate(source, { image: Buffer.alloc(THUMBNAIL_MAX_BYTES), activate: true }), /smaller than/);
  await assert.rejects(restarted.generate(source, { image: Buffer.from("bad image"), activate: true }), /JPEG or PNG/);
  await assert.rejects(restarted.generate(source, { image: Buffer.from("89504e470d0a1a0a", "hex"), activate: true }), /decodable/);
  assert.equal((await restarted.current(source)).id, initial.id);
  const candidate = await restarted.generate(source, { timestamp: 1 });
  assert.equal(candidate.method, "frame");
  assert.equal((await restarted.current(source)).id, initial.id);
  await restarted.activate(source, candidate.id);
  assert.equal((await restarted.current(source)).id, candidate.id);
  const customPng = await restarted.generate(source, { image: await readFile(png), activate: true });
  assert.equal(customPng.method, "custom");
  const customJpeg = await restarted.generate(source, { image: await readFile(still), activate: true });
  assert.equal(customJpeg.method, "custom");
  assert.equal((await restarted.current(source)).id, customJpeg.id);
  await writeFile(path.join(service.directory, `${customJpeg.id}.jpg`), "corrupt");
  await assert.rejects(restarted.readApproved(source, customJpeg), /corrupted/);
  assert.equal(await restarted.current(source), undefined);
  const restored = await restarted.ensure(source, 0.6);
  assert.equal(restored.method, "automatic");
  assert.notEqual(restored.id, initial.id);
  const app = createApp({ thumbnails: restarted, youtubeUploadService: { async thumbnailSource(filename) {
    assert.equal(filename, source.filename);
    return source;
  } }, outputDirectory: root, publicDirectory: root });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const existing = await fetch(`${base}/api/thumbnails`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: source.filename, action: "ensure" }) });
  assert.equal(existing.status, 200);
  assert.equal((await existing.json()).thumbnail.id, restored.id);
  const preview = await fetch(`${base}${restored.previewUrl}`);
  assert.match(preview.headers.get("content-type"), /image\/jpeg/);
  assert.equal((await preview.arrayBuffer()).byteLength, restored.size);
  const oversized = await fetch(`${base}/api/thumbnails/custom?filename=${source.filename}`, {
    method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: Buffer.alloc(THUMBNAIL_MAX_BYTES),
  });
  assert.equal(oversized.status, 413);
  const customResponse = await fetch(`${base}/api/thumbnails/custom?filename=${source.filename}`, {
    method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: await readFile(png),
  });
  assert.equal(customResponse.status, 200);
  assert.equal((await customResponse.json()).thumbnail.method, "custom");
});
