import path from "node:path";
import { createWriteStream } from "node:fs";
import { link, mkdtemp, rm } from "node:fs/promises";
import { pipeline } from "node:stream/promises";

export const DEFAULT_VISUAL_ASSET_UPLOAD_BYTES = 256 * 1024 * 1024;

class VisualAssetError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function assetStem(encodedFilename) {
  let filename;
  try { filename = decodeURIComponent(encodedFilename ?? ""); }
  catch { throw new VisualAssetError("The visual asset filename is invalid."); }
  if (!/\.mp4$/i.test(filename) || /[/\\:\x00-\x1f\x7f]/.test(filename)) {
    throw new VisualAssetError("Choose an MP4 with a filename that does not contain a path.");
  }
  const stem = filename.replace(/(?:\.mp4)+$/i, "").normalize("NFKD")
    .replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 140).replace(/^[-_]+|[-_]+$/g, "");
  return !stem || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem) ? "visual-asset" : stem;
}

export async function importVisualAsset(request, { directory, probe, maxBytes }) {
  const stem = assetStem(request.get("X-Visual-Asset-Filename"));
  const tooLarge = () => new VisualAssetError(`The visual exceeds the ${maxBytes.toLocaleString("en-US")}-byte upload limit. Choose a smaller MP4.`, 413);
  if (Number(request.get("Content-Length")) > maxBytes) throw tooLarge();

  const temporaryDirectory = await mkdtemp(path.join(directory, ".import-"));
  const temporaryFile = path.join(temporaryDirectory, "asset.mp4");
  try {
    let size = 0;
    async function* boundedUpload() {
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > maxBytes) throw tooLarge();
        yield chunk;
      }
    }
    await pipeline(boundedUpload(), createWriteStream(temporaryFile, { flags: "wx", mode: 0o600 }));
    if (!size) throw new VisualAssetError("The selected MP4 is empty. Choose a nonempty video file.");

    let media;
    try { media = await probe(temporaryFile); }
    catch (error) {
      if (error?.statusCode === 503) throw new VisualAssetError("FFprobe is unavailable. Check FFPROBE_PATH and restart the application.", 503);
      throw new VisualAssetError("FFprobe could not read the MP4. Choose an intact MP4 video.");
    }
    if (!media.formatName?.split(",").includes("mp4") || media.majorBrand === "qt") {
      throw new VisualAssetError("The file is not an MP4 container. Choose an MP4 export.");
    }
    const video = media.streams?.find((stream) => stream.codecType === "video");
    const duration = video?.duration ?? media.duration;
    if (!video?.width || !video.height || !video.framesRead || !Number.isFinite(duration) || duration <= 0) {
      throw new VisualAssetError("The MP4 needs a playable video stream with a positive duration.");
    }
    for (let number = 1; ; number += 1) {
      const filename = `${stem}${number === 1 ? "" : `-${number}`}.mp4`;
      try { await link(temporaryFile, path.join(directory, filename)); }
      catch (error) { if (error.code === "EEXIST") continue; throw error; }
      return { filename, size, duration, width: video.width, height: video.height };
    }
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}
