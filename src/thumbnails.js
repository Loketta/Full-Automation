import crypto from "node:crypto";
import path from "node:path";
import { link, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { probeMedia, SpawnProcessRunner } from "./video.js";

export const THUMBNAIL_MAX_BYTES = 2_000_000;
const WIDTH = 1280;
const HEIGHT = 720;
const ID = /^[a-f0-9-]{36}$/;
// Fit the display aspect ratio, including anamorphic sources, then pad to 16:9.
const FIT = "scale=w='max(2,trunc(min(1280,720*dar)/2)*2)':h='max(2,trunc(min(720,1280/dar)/2)*2)',setsar=1,pad=1280:720:(ow-iw)/2:(oh-ih)/2:black";

export class ThumbnailError extends Error {
  constructor(message, statusCode = 400) { super(message); this.statusCode = statusCode; }
}

export function thumbnailTimestamps(duration, loopDuration) {
  if (!Number.isFinite(duration) || duration <= 0) throw new ThumbnailError("The completed video has no usable duration.");
  const loop = Number.isFinite(loopDuration) && loopDuration > 0 ? Math.min(loopDuration, duration) : undefined;
  const margin = Math.min((loop ?? duration) / 10, 0.25);
  const preferred = loop ? loop / 2 : Math.min(3, duration / 3);
  const window = loop ?? Math.min(duration, 12);
  const times = [preferred, window / 4, window * 0.75, window / 2]
    .map((time) => Math.min(duration - margin, Math.max(margin, time)));
  if (duration <= 0.25) times.push(0);
  return [...new Set(times.map((time) => Number(time.toPrecision(10))))];
}

export class ThumbnailService {
  constructor(outputDirectory, { ffmpeg = "ffmpeg", ffprobe = "ffprobe", runner = new SpawnProcessRunner(),
    randomUUID = crypto.randomUUID, now = () => new Date() } = {}) {
    Object.assign(this, { ffmpeg, ffprobe, runner, randomUUID, now });
    this.directory = path.resolve(outputDirectory, "thumbnails");
    this.jobs = new Map();
  }

  async initialize() {
    await mkdir(this.directory, { recursive: true });
    this.directory = await realpath(this.directory);
  }

  #pointer(source) {
    const key = crypto.createHash("sha256").update(source.filename).digest("hex");
    return path.join(this.directory, `active-${key}.json`);
  }

  async current(source) {
    try {
      const { id } = JSON.parse(await readFile(this.#pointer(source), "utf8"));
      return (await this.readApproved(source, { id })).thumbnail;
    } catch (error) {
      if (error instanceof ThumbnailError || error instanceof SyntaxError || error.code === "ENOENT") return undefined;
      throw error;
    }
  }

  async readApproved(source, expected) {
    const { body, thumbnail } = await this.read(expected.id);
    if (thumbnail.videoFilename !== source.filename || thumbnail.videoFingerprint !== source.fingerprint ||
        (expected.fingerprint && expected.fingerprint !== thumbnail.fingerprint)) {
      throw new ThumbnailError("The approved thumbnail or its source video changed. Review the thumbnail again.", 409);
    }
    return { body, thumbnail };
  }

  async read(id) {
    if (typeof id !== "string" || !ID.test(id)) throw new ThumbnailError("Invalid thumbnail identifier.");
    try {
      const image = path.join(this.directory, `${id}.jpg`);
      const details = await realpath(image);
      if (details !== image) throw new Error("Unexpected thumbnail path");
      const info = await stat(details);
      if (!info.isFile() || info.size <= 0 || info.size >= THUMBNAIL_MAX_BYTES) throw new Error("Unexpected image size");
      const record = JSON.parse(await readFile(path.join(this.directory, `${id}.json`), "utf8"));
      const body = await readFile(details);
      if (record.id !== id || record.fingerprint !== fingerprint(body) || record.size !== body.length ||
          record.width !== WIDTH || record.height !== HEIGHT || record.format !== "jpeg") throw new Error("Fingerprint mismatch");
      return { body, thumbnail: publicThumbnail(record) };
    } catch {
      throw new ThumbnailError("The thumbnail is missing or corrupted. Generate a replacement.", 404);
    }
  }

  ensure(source, loopDuration) {
    const existing = this.jobs.get(source.filename);
    if (existing) return existing.then(() => this.ensure(source, loopDuration));
    return this.#run(source, async () => await this.current(source) ?? this.#generate(source, { loopDuration, activate: true }));
  }

  generate(source, options) { return this.#run(source, () => this.#generate(source, options)); }

  activate(source, id) {
    return this.#run(source, async () => {
      const { thumbnail } = await this.readApproved(source, { id });
      await this.#publishPointer(source, id);
      return thumbnail;
    });
  }

  #run(source, operation) {
    if (this.jobs.has(source.filename)) throw new ThumbnailError("A thumbnail operation is already in progress for this video.", 409);
    const job = Promise.resolve().then(operation).finally(() => this.jobs.delete(source.filename));
    this.jobs.set(source.filename, job);
    return job;
  }

  async #generate(source, { timestamp, image, loopDuration, activate = false } = {}) {
    if (timestamp !== undefined && (typeof timestamp !== "number" || !Number.isFinite(timestamp) || timestamp < 0 || timestamp >= source.duration)) {
      throw new ThumbnailError("Enter a frame timestamp within the video duration.");
    }
    if (image && (!Buffer.isBuffer(image) || !image.length || image.length >= THUMBNAIL_MAX_BYTES)) {
      throw new ThumbnailError("Choose a JPEG or PNG smaller than 2 MB.");
    }
    const temporary = await mkdtemp(path.join(this.directory, ".thumbnail-"));
    const output = path.join(temporary, "frame.jpg");
    try {
      let input = source.path;
      let format = ["-f", "mov"];
      if (image) {
        const isPng = image.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
        const isJpeg = image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
        if (!isPng && !isJpeg) throw new ThumbnailError("The custom thumbnail must contain JPEG or PNG image data.");
        format = ["-f", isPng ? "png_pipe" : "jpeg_pipe"];
        input = path.join(temporary, "custom");
        await writeFile(input, image, { flag: "wx" });
        let stream;
        try {
          const result = await this.runner.capture(this.ffprobe, ["-v", "error", "-protocol_whitelist", "file", ...format,
            "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", input]);
          stream = JSON.parse(result.stdout).streams?.[0];
        } catch (error) {
          if (error.statusCode === 503) throw new ThumbnailError("FFprobe is unavailable. Check the configured executable path.", 503);
        }
        if (!Number.isInteger(stream?.width) || !Number.isInteger(stream?.height) || stream.width < 1 || stream.height < 1 ||
            stream.width > 8192 || stream.height > 8192 || stream.width * stream.height > 32_000_000) {
          throw new ThumbnailError("Choose a decodable JPEG or PNG no larger than 8192 pixels per side and 32 megapixels.");
        }
      }
      const candidates = image ? [undefined] : timestamp === undefined ? thumbnailTimestamps(source.duration, loopDuration) : [timestamp];
      for (const time of candidates) {
        const seek = time === undefined ? [] : ["-ss", String(time)];
        const inputArgs = ["-protocol_whitelist", "file", ...format, ...seek, "-i", input, "-map", "0:V:0", "-frames:v", "1"];
        for (const quality of [3, 8, 16]) {
          await rm(output, { force: true });
          let body;
          try {
            if (!image && quality === 3) {
              const result = await this.runner.capture(this.ffmpeg, ["-v", "error", "-xerror", ...inputArgs,
                "-vf", "scale=64:36,signalstats,metadata=mode=print:file=-", "-f", "null", "-"]);
              const low = Number(/lavfi\.signalstats\.YLOW=(\d+)/.exec(result.stdout)?.[1]);
              const high = Number(/lavfi\.signalstats\.YHIGH=(\d+)/.exec(result.stdout)?.[1]);
              if (!Number.isFinite(high) || high <= 24 || high - low < 5) break;
            }
            await this.runner.capture(this.ffmpeg, ["-v", "error", "-xerror", "-n", ...inputArgs,
              "-vf", FIT, "-map_metadata", "-1", "-threads", "1", "-c:v", "mjpeg", "-q:v", String(quality), "-update", "1", output]);
            const info = await stat(output);
            if (info.size >= THUMBNAIL_MAX_BYTES) continue;
            const media = await probeMedia(this.runner, this.ffprobe, output);
            const stream = media.streams.find((item) => item.codecType === "video");
            if (stream?.codecName !== "mjpeg" || stream.width !== WIDTH || stream.height !== HEIGHT || info.size <= 0) break;
            body = await readFile(output);
          } catch (error) {
            if (error instanceof ThumbnailError || error.code === "EACCES" || error.code === "ENOSPC") throw error;
            if (error.statusCode === 503) throw new ThumbnailError("FFmpeg or FFprobe is unavailable. Check the configured executable paths.", 503);
            break;
          }
          return await this.#commit(source, output, body, time, image ? "custom" : timestamp === undefined ? "automatic" : "frame", activate);
        }
      }
      throw new ThumbnailError(image ? "The image could not be decoded and converted to a valid thumbnail." :
        "No usable frame was found. Try a different timestamp or import a custom thumbnail.");
    } finally {
      await rm(temporary, { recursive: true, force: true, maxRetries: 2 });
    }
  }

  async #commit(source, output, body, timestamp, method, activate) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const id = this.randomUUID();
      if (!ID.test(id)) throw new ThumbnailError("Could not allocate a thumbnail identifier.", 500);
      const image = path.join(this.directory, `${id}.jpg`);
      const descriptor = path.join(this.directory, `${id}.json`);
      const record = { id, videoFilename: source.filename, videoFingerprint: source.fingerprint, fingerprint: fingerprint(body),
        method, timestamp, width: WIDTH, height: HEIGHT, format: "jpeg", size: body.length, createdAt: this.now().toISOString() };
      try { await link(output, image); }
      catch (error) { if (error.code === "EEXIST") continue; throw error; }
      const stagedDescriptor = path.join(path.dirname(output), `${id}.json`);
      try {
        await writeFile(stagedDescriptor, JSON.stringify(record), { flag: "wx", mode: 0o600 });
        await link(stagedDescriptor, descriptor);
      }
      catch (error) {
        await rm(image, { force: true });
        if (error.code === "EEXIST") continue;
        throw error;
      }
      if (activate) await this.#publishPointer(source, id);
      return publicThumbnail(record);
    }
    throw new ThumbnailError("Could not allocate a unique thumbnail filename.", 500);
  }

  async #publishPointer(source, id) {
    const temporary = await mkdtemp(path.join(this.directory, ".thumbnail-pointer-"));
    const pointer = path.join(temporary, "active.json");
    try {
      await writeFile(pointer, JSON.stringify({ id }), { flag: "wx", mode: 0o600 });
      await rename(pointer, this.#pointer(source));
    } finally { await rm(temporary, { recursive: true, force: true, maxRetries: 2 }); }
  }
}

function fingerprint(body) { return crypto.createHash("sha256").update(body).digest("hex"); }
function publicThumbnail(record) { return { ...record, previewUrl: `/api/thumbnails/${record.id}/image` }; }
