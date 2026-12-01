import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import path from "node:path";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { Readable } from "node:stream";
import { createApp } from "../src/app.js";
import { CompilationVideoService } from "../src/compilation-video.js";

test("local visual import validates, publishes without overwriting, and cleans up rejected uploads", async (t) => {
  const root = await mkdtemp(path.join(process.cwd(), ".test-tmp-visual-upload-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const service = new CompilationVideoService(root, {
    maxUploadBytes: 16,
    runner: { async check() {} },
    async probeUpload(filename) {
      const content = await readFile(filename, "utf8");
      if (content === "corrupt") throw new Error("Decode failed");
      return {
        formatName: content === "wrong container" ? "matroska" : "mov,mp4",
        duration: content === "bad duration" ? Infinity : 2,
        streams: content === "audio" ? [{ codecType: "audio" }] :
          [{ codecType: "video", width: 320, height: 180, framesRead: 30 }],
      };
    },
  });
  await service.initialize();
  const server = createApp({ compilationVideoService: service, outputDirectory: root, publicDirectory: root }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}/api/compilation-videos`;
  const upload = (filename, body, headers = {}) => fetch(`${base}/assets`, {
    method: "POST", duplex: "half", body,
    headers: { "Content-Type": "application/octet-stream", "X-Visual-Asset-Filename": encodeURIComponent(filename), ...headers },
  });
  const responses = await Promise.all([upload("Harbour Docks.mp4.mp4", "first"), upload("Harbour Docks.MP4", "second")]);
  const published = new Map();
  for (const [index, response] of responses.entries()) {
    assert.equal(response.status, 201);
    const { asset } = await response.json();
    assert.equal(asset.duration, 2);
    published.set(asset.filename, index === 0 ? "first" : "second");
  }
  const filenames = ["Harbour-Docks-2.mp4", "Harbour-Docks.mp4"];
  assert.deepEqual([...published.keys()].sort(), filenames);
  const sources = await (await fetch(`${base}/sources`)).json();
  assert.deepEqual(sources.assets.map((asset) => asset.filename).sort(), filenames);

  for (const [filename, body, status, message, headers] of [
    ["bad.mp4", "wrong container", 400, /not an MP4/],
    ["bad.mp4", "corrupt", 400, /intact MP4/],
    ["bad.mp4", "audio", 400, /video stream/],
    ["bad.mp4", "bad duration", 400, /positive duration/],
    ["bad.mp4", "", 400, /empty/],
    ["bad.mp4", "x".repeat(17), 413, /upload limit/],
    ["bad.mp4", Readable.from([Buffer.alloc(10), Buffer.alloc(10)]), 413, /upload limit/],
    ["../escape.mp4", "video", 400, /path/],
    ["C:\\escape.mp4", "video", 400, /path/],
    ["bad.mov", "video", 400, /MP4/],
    ["bad.mp4", "video", 403, /local application/, { Origin: "https://example.com" }],
  ]) {
    const response = await upload(filename, body, headers);
    assert.equal(response.status, status);
    assert.match((await response.json()).error, message);
    assert.deepEqual((await readdir(service.assetsDirectory)).sort(), filenames);
  }
  for (const [filename, content] of published) {
    assert.equal(await readFile(path.join(service.assetsDirectory, filename), "utf8"), content);
  }
});
