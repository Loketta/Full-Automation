import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createContext, runInContext } from "node:vm";

test("metadata UI keeps import and generation separate from the explicitly confirmed private upload", async () => {
  const [html, app] = await Promise.all([readFile("public/index.html", "utf8"), readFile("public/app.js", "utf8")]);
  assert.match(html, /Import Channel Style/); assert.match(html, /Refresh Channel Style/); assert.match(html, /Chapter preview/); assert.match(html, /Use in Private Upload/);
  assert.match(app, /\/api\/youtube\/metadata\/import/); assert.match(app, /\/api\/youtube\/metadata\/generate/); assert.match(app, /\/api\/youtube\/metadata\/approve/);
  assert.match(app, /Copied to the Private Upload form/); assert.match(app, /approvedYouTubeUploadPlan = undefined/);
  assert.match(html, /Export metadata for review/); assert.match(html, /Import reviewed analysis/); assert.match(html, /Accept proposed profile changes/);
  assert.match(html, /Compilation variables/); assert.match(html, /Individual-track variables/); assert.match(html, /Metadata type/); assert.match(html, /Generated project track/);
  assert.match(app, /generate-track/); assert.match(app, /Primary genres/); assert.match(app, /Secondary influences/); assert.match(app, /Omitted:/);
  assert.match(app, /youtubeMetadataUse\.disabled = individual/);
  assert.match(html, /project-thematic-opening/); assert.match(html, /youtube-style-ai-credit/); assert.match(app, /Save thematic opening/);
  assert.match(html, /Recover legacy chapter provenance/); assert.match(html, /Review WAV recovery/); assert.match(html, /Review selected MP4 association/); assert.match(app, /No verified chapters are available; no timestamps were guessed/); assert.match(app, /Provenance:/);
  assert.match(app, /beyond-the-blackwall\.json/); assert.match(app, /analysis-import/); assert.match(app, /existing profile fields are unchanged/); assert.doesNotMatch(app, /Gemini|billable requests|metadata\/ai/);
  assert.match(html, /Review evidence-backed legacy link repair/); assert.match(app, /link-repair\/plan/); assert.match(app, /link-repair\/approve/); assert.match(app, /No recordings or media files will be modified/);
  const generate = app.slice(app.indexOf("async function generateYouTubeMetadata"), app.indexOf("async function approveYouTubeMetadata")); assert.doesNotMatch(generate, /\/api\/youtube\/uploads/);
  assert.match(generate, /catch \(error\).*youtubeMetadataStatus\.textContent = error\.message/s);
});

test("render sync and local refresh preserve drafts and switch only through fresh selection", async () => {
  const app = await readFile("public/app.js", "utf8");
  const functions = (first, next) => app.slice(app.indexOf(first), app.indexOf(next));
  class Option {
    constructor(text, value) { Object.assign(this, { text, value }); }
  }
  function field(value = "") {
    return {
      value, parentElement: {}, options: [], classList: { toggle() {} },
      replaceChildren(...options) { this.options = options; this.value = options[0]?.value ?? ""; },
    };
  }
  const projects = [{ id: "old-project", name: "Old", tracks: [{ id: "track", title: "Track", libraryTrackId: "mp3" }] },
    { id: "new-project", name: "New", tracks: [] }];
  const mixes = [{ id: "old-mix", title: "Old" }, { id: "new-mix", title: "New" }];
  const calls = [];
  let confirmReplacement = false;
  let creativeMatches = false;
  let sources = [{ filename: "old.mp4", size: 10 }];
  const context = createContext({
    Option, URLSearchParams, projects, mixes, uploadSourceRequestId: 0, appliedUploadSourceRequestId: 0,
    metadataSelectionRevision: 0, generatedYouTubeMetadata: undefined, pendingCompilationFilename: undefined,
    approvedYouTubeUploadPlan: {}, youtubeUploadPoll: undefined, clearInterval() {},
    window: { confirm: (message) => message === "Confirm local render" || confirmReplacement }, document: { createElement: () => ({}) },
    buildCompilationVideoConfirmation: () => "Confirm local render",
    approvedCompilationPlan: { master: { filename: "master.wav" }, asset: { filename: "asset.mp4" }, outputFilename: "new.mp4", snapshot: "plan" },
    compilationStatus: field(), compilationPlanDetails: { append() {} },
    formatUploadBytes: String, renderYouTubeUploadRecords() {},
    async apiJson(url) {
      calls.push(url);
      if (url === "/api/projects") return { projects };
      if (url === "/api/mixes") return { mixes };
      if (url === "/api/youtube/uploads") return { sources, records: [], status: {} };
      if (url === "/api/compilation-videos/render") {
        sources = [...sources, { filename: "new.mp4", size: 20 }];
        return { video: { filename: "new.mp4", downloadUrl: "/compilation-videos/new.mp4" } };
      }
      if (url.endsWith("filename=new.mp4")) return { projectId: "new-project", mixId: "new-mix", message: "Verified" };
      if (url.startsWith("/api/youtube/metadata/creative-import?")) {
        if (!creativeMatches) throw new Error("Source snapshot changed.");
        return { metadata: { mode: "creative", kind: "compilation", title: "Imported title", description: "Imported prose",
          tags: [], hashtags: [], warnings: [], source: { filename: "new.mp4" } } };
      }
      throw new Error(`Unexpected request ${url}`);
    },
    youtubeMetadataKind: field("compilation"), youtubeMetadataProject: field("old-project"),
    youtubeMetadataMix: field("old-mix"), youtubeMetadataSource: field("old.mp4"), youtubeUploadSource: field("old.mp4"),
  });
  for (const key of [
    "youtubeMetadataTrack", "youtubeMetadataTitle", "youtubeMetadataDescription", "youtubeMetadataTags", "youtubeMetadataGenerate",
    "youtubeMetadataSwitch", "youtubeMetadataRefresh", "youtubeMetadataAssetsStatus", "youtubeMetadataAssociation",
    "youtubeUploadPlanDetails", "youtubeUploadStatus", "youtubeMetadataApprove", "youtubeMetadataUse", "youtubeMetadataStatus",
    "youtubeLinkRepair", "youtubeChapterPreview", "youtubeMetadataAnalysis", "youtubeMetadataMode", "youtubeCreativeStatus", "youtubeCreativeSource", "youtubeCreativeFile",
  ]) context[key] = field();
  runInContext([
    functions("async function renderCompilationVideo", "async function reviewMasterRecovery"),
    functions("async function loadYouTubeUploads", "async function loadYouTubeMetadata"),
    functions("function refreshYouTubeMetadataSelectors", "async function importYouTubeStyle"),
    functions("function youtubeMetadataInputs", "async function generateYouTubeMetadata"),
    functions("function showYouTubeMetadataPreview", "async function reviewProjectMixLinkRepair"),
  ].join("\n"), context);
  await context.loadYouTubeUploads();
  await context.renderCompilationVideo({ currentTarget: field() });
  assert.equal(context.youtubeMetadataSource.value, "new.mp4");
  assert.equal(context.youtubeMetadataProject.value, "new-project");
  assert.equal(context.youtubeMetadataMix.value, "new-mix");
  assert.equal(context.youtubeMetadataAssociation.textContent, "Verified");
  assert.equal(context.youtubeUploadSource.value, "old.mp4");
  assert.ok(context.youtubeUploadSource.options.some((option) => option.value === "new.mp4"));
  assert.equal(context.youtubeMetadataTrack.parentElement.hidden, true);

  context.youtubeMetadataKind.value = "individual";
  context.youtubeMetadataProject.value = "old-project";
  context.refreshYouTubeMetadataSelectors();
  context.youtubeMetadataTrack.value = "track";
  context.youtubeMetadataTitle.value = "Unsaved title";
  context.generatedYouTubeMetadata = { inputSnapshot: "approved" };
  await context.syncRenderedCompilation("new.mp4");
  assert.equal(context.youtubeMetadataSwitch.hidden, false);
  assert.equal(context.generatedYouTubeMetadata.inputSnapshot, "approved");
  assert.equal(context.youtubeMetadataMix.parentElement.hidden, true);
  assert.equal(context.youtubeMetadataSource.parentElement.hidden, true);
  assert.equal(context.youtubeMetadataTrack.parentElement.hidden, false);
  assert.equal(context.youtubeMetadataInputKey(), '{"projectId":"old-project","trackId":"track"}');
  await context.refreshYouTubeMetadataAssets();
  assert.equal(context.youtubeMetadataTrack.value, "track");
  assert.equal(context.youtubeMetadataTitle.value, "Unsaved title");
  assert.equal(context.generatedYouTubeMetadata.inputSnapshot, "approved");
  await context.selectRenderedCompilation("new.mp4");
  assert.equal(context.generatedYouTubeMetadata, undefined);
  assert.equal(context.youtubeMetadataApprove.disabled, true);
  assert.equal(context.youtubeMetadataTitle.value, "Unsaved title");
  assert.equal(context.youtubeMetadataInputKey(), '{"projectId":"new-project","mixId":"new-mix","sourceFilename":"new.mp4"}');
  assert.ok(calls.every((url) => !/generate|approve|\/plan/.test(url)));
  const files = [{ name: "response.json", size: 200 }];
  await context.importCreativeMetadata(files);
  assert.match(context.youtubeCreativeStatus.textContent, /snapshot changed/);
  assert.equal(context.youtubeMetadataTitle.value, "Unsaved title");
  creativeMatches = true;
  await context.importCreativeMetadata(files);
  assert.match(context.youtubeCreativeStatus.textContent, /draft was kept/);
  assert.equal(context.youtubeMetadataTitle.value, "Unsaved title");
  confirmReplacement = true;
  await context.importCreativeMetadata(files);
  assert.equal(context.youtubeMetadataTitle.value, "Imported title");
  assert.equal(context.youtubeMetadataUse.disabled, true);
  assert.equal(context.youtubeMetadataApprove.disabled, false);
  assert.match(context.youtubeMetadataMode.textContent, /imported creative metadata/);
  assert.ok(calls.every((url) => !/\/approve$|\/plan$/.test(url)));
});
