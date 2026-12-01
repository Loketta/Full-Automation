import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { ProjectNotFoundError, ProjectStore } from "../src/projects.js";
import { TrackLibrary } from "../src/library.js";
import { MixStore } from "../src/mixes.js";
import { CompilationVideoService } from "../src/compilation-video.js";
import { YouTubeUploadService, YouTubeUploadStore } from "../src/youtube-uploads.js";
import { YouTubeMetadataService, YouTubeMetadataStore } from "../src/youtube-metadata.js";
import { createApp } from "../src/app.js";
import { once } from "node:events";

test("metadata generation integrates the real local stores and reports invalid selections", async (t) => {
  const output = await mkdtemp(path.join(process.cwd(), ".test-tmp-youtube-metadata-integration-")); t.after(() => rm(output, { recursive: true, force: true }));
  const projects = new ProjectStore(output); const library = new TrackLibrary(output); const mixStore = new MixStore(output);
  await Promise.all([projects.initialize(), library.initialize(), mixStore.initialize()]);
  const project = await projects.import({ version: 1, name: "Synthetic Project", theme: "Instrumental cyberpunk industrial music.", tracks: ["Alpha", "Beta", "Gamma"].map((title) => ({ title, direction: "Industrial", prompt: `Instrumental cyberpunk industrial track for ${title}. No vocals.` })) });
  await projects.update(project.id, { thematicOpening: "Music for the late nights." });
  const recordings = [];
  for (const [index, planned] of project.tracks.entries()) {
    const filename = `synthetic-${index}.mp3`; await writeFile(path.join(output, filename), `audio-${index}`);
    const recording = await library.registerGenerated({ filename, title: planned.title, prompt: planned.prompt, projectId: project.id, plannedTrackId: planned.id }); await library.update(recording.id, { reviewStatus: "Keep" }); await projects.linkGenerated(project.id, planned.id, recording.id); recordings.push(recording);
  }
  const mix = await mixStore.create({ title: "Synthetic Mix", trackIds: recordings.map((item) => item.id), crossfadeSeconds: 0 });
  const timeline = recordings.map((item, index) => ({ trackId: item.id, title: item.title, startSeconds: index * 20, duration: 20 })); await mixStore.recordExport(mix.id, { filename: "synthetic.wav", snapshot: "mix-snapshot", timeline });
  const sourceDirectory = path.join(output, "compilation-videos"); await mkdir(sourceDirectory, { recursive: true }); const sourceFilename = "synthetic.mp4"; await writeFile(path.join(sourceDirectory, sourceFilename), "synthetic completed mp4");
  const uploadStore = new YouTubeUploadStore(output, "test-secret"); const uploadService = new YouTubeUploadService(output, {}, uploadStore, { probe: async () => ({ duration: 60, streams: [{ codecType: "video", duration: 60 }, { codecType: "audio", duration: 60 }] }) }); await uploadService.initialize(); const source = await uploadService.describeSource(sourceFilename);
  await writeFile(path.join(output, "compilation-video-exports.json"), JSON.stringify({ version: 1, exports: [{ filename: sourceFilename, outputFingerprint: source.fingerprint, masterFilename: "synthetic.wav", duration: 60, mixId: mix.id, mixExportSnapshot: "mix-snapshot", timeline }] }));
  const compilationVideoService = new CompilationVideoService(output, { runner: { async check() {} }, mixStore }); await compilationVideoService.initialize();
  const metadata = new YouTubeMetadataService({ store: new YouTubeMetadataStore(output), projects, library, mixStore, uploadService, compilationVideoService }); await metadata.initialize(); await metadata.saveProfile({ titleTemplate: "{project} | {duration} {genre}", compilationTitleTemplate: "{project} | {duration} Mix", introduction: "Music for {mood_or_scene}.", tags: ["cyberpunk"], hashtags: ["#cyberpunk"] });
  const app = createApp({ youtubeMetadataService: metadata, youtubeUploadService: uploadService, projects, library, outputDirectory: output, publicDirectory: output });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const sourcesResponse = await fetch(`${base}/api/youtube/uploads`);
  assert.equal(sourcesResponse.status, 200);
  assert.equal((await sourcesResponse.json()).sources[0].filename, sourceFilename);
  const selectionResponse = await fetch(`${base}/api/youtube/metadata/compilation-selection?filename=${sourceFilename}`);
  assert.equal(selectionResponse.status, 200);
  const selection = await selectionResponse.json();
  assert.equal(selection.projectId, project.id);
  assert.equal(selection.mixId, mix.id);
  assert.match(selection.message, /Verified/);
  const generated = await metadata.generate({ projectId: project.id, mixId: mix.id, sourceFilename }); assert.match(generated.title, /Synthetic Project/); assert.match(generated.description, /00:00 Alpha/); assert.match(generated.chapters, /00:20 Beta/); assert.equal(generated.timeline.length, 3); assert.doesNotMatch(generated.description, /grounded in|project's saved theme|generation prompt|BPM|key signature/i);
  assert.deepEqual(generated.description.match(/Music for /g), ["Music for "]);
  assert.doesNotMatch(generated.warnings.join(" "), /Introduction template|mood_or_scene/);
  assert.equal(metadata.state().profile.introduction, "Music for {mood_or_scene}.");
  await metadata.saveProfile({ ...metadata.state().profile, mandatoryTags: ["Blackwall"], mandatoryHashtags: ["#Blackwall"], footer: "Return to the Blackwall." });
  const choice = { kind: "compilation", projectId: project.id, mixId: mix.id, sourceFilename };
  const briefReply = await fetch(`${base}/api/youtube/metadata/creative-brief`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(choice),
  });
  assert.equal(briefReply.status, 200);
  const { filename, brief } = await briefReply.json();
  assert.equal(filename, "synthetic-project-creative-brief.json");
  assert.equal(brief.source.durationSeconds, 60);
  assert.deepEqual(brief.intendedTracks.map((track) => track.title), ["Alpha", "Beta", "Gamma"]);
  assert.match(brief.intendedTracks[0].prompt, /No vocals/);
  assert.match(brief.creativeEvidence, /No independent audio analysis/);
  assert.doesNotMatch(JSON.stringify(brief), /test-secret|synthetic\.mp4|\.test-tmp|oauth|outputFingerprint/i);
  const creativeReply = {
    schemaVersion: brief.schemaVersion, briefId: brief.briefId, sourceSnapshot: brief.sourceSnapshot, metadataType: brief.metadataType,
    title: "Steel After Dark | 1 Minute", description: "Mechanical rhythms carry the tension from one piece to the next.",
    listeningRecommendations: ["For focused late-night listening."], tags: ["blackwall", "industrial pulse"], hashtags: ["#BLACKWALL", "#IndustrialPulse"],
  };
  const creativeImportUrl = `${base}/api/youtube/metadata/creative-import?${new URLSearchParams(choice)}`;
  const postCreative = (body) => fetch(creativeImportUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body });
  const response = await postCreative(JSON.stringify(creativeReply));
  assert.equal(response.status, 200);
  const creative = (await response.json()).metadata;
  assert.deepEqual(creative.tags, ["Blackwall", "industrial pulse"]);
  assert.deepEqual(creative.hashtags, ["#Blackwall", "#IndustrialPulse"]);
  assert.match(creative.description, /^Music for the late nights\.\n\nMechanical[\s\S]+Tracklist\n00:00 Alpha[\s\S]+Google Lyria[\s\S]+Return to the Blackwall\.\n\n#Blackwall #IndustrialPulse$/);
  assert.doesNotMatch(creative.warnings.join(" "), /Introduction template|mood_or_scene/);
  assert.equal(metadata.state().approvals.length, 0);
  for (const [raw, expected] of [
    ["{broken", 400],
    [JSON.stringify({ ...creativeReply, schemaVersion: 2 }), 400],
    [JSON.stringify({ ...creativeReply, chapterTimestamps: ["00:00"] }), 400],
    [JSON.stringify({ ...creativeReply, title: "Steel After Dark | 2 Hours" }), 400],
    [JSON.stringify({ ...creativeReply, description: "<script>alert(1)</script>" }), 400],
    [JSON.stringify({ ...creativeReply, description: "A".repeat(4950) }), 400],
    [JSON.stringify({ ...creativeReply, tags: ["B".repeat(499)] }), 400],
    [JSON.stringify({ ...creativeReply, description: "Tracklist\n99:99 Invented" }), 400],
    [JSON.stringify({ ...creativeReply, hashtags: ["#Two Words"] }), 400],
    [JSON.stringify({ ...creativeReply, tags: ["Industrial", "industrial"] }), 400],
    [JSON.stringify({ ...creativeReply, briefId: "0".repeat(64) }), 409],
    [JSON.stringify({ ...creativeReply, metadataType: "individual" }), 400],
    ["x".repeat(65537), 413],
  ]) {
    assert.equal((await postCreative(raw)).status, expected, raw.slice(0, 90));
  }
  await assert.rejects(() => metadata.approve({ ...choice, ...creative, description: creative.description.replace("00:20 Beta", "00:21 Fake") }), /verified tracklist/);
  const approval = await metadata.approve({ ...choice, ...creative });
  assert.equal(approval.mode, "creative");
  assert.deepEqual(await metadata.verifyCreativeApproval(approval.id), { valid: true });
  const reopened = new YouTubeMetadataService({ store: new YouTubeMetadataStore(output), projects, library, mixStore, uploadService, compilationVideoService });
  await reopened.initialize();
  assert.equal((await reopened.importCreativeMetadata({ ...choice, raw: JSON.stringify(creativeReply) })).inputSnapshot, creative.inputSnapshot);
  await metadata.saveProfile({ ...metadata.state().profile, footer: "Updated credit and branding." });
  await assert.rejects(() => metadata.verifyCreativeApproval(approval.id), /changed after approval/);
  await assert.rejects(() => metadata.importCreativeMetadata({ ...choice, raw: JSON.stringify(creativeReply) }), /saved information changed/);
  const unrelated = await projects.import({ version: 1, name: "Other Project", theme: "Instrumental ambient.", tracks: [{ title: "Other", direction: "Slow", prompt: "Compose a very slow instrumental ambient recording." }] });
  await assert.rejects(() => metadata.importCreativeMetadata({ ...choice, projectId: unrelated.id, raw: JSON.stringify(creativeReply) }), /project|source/i);
  const individual = { kind: "individual", projectId: project.id, trackId: project.tracks[0].id };
  const individualBrief = (await metadata.exportCreativeBrief(individual)).brief;
  assert.deepEqual(individualBrief.intendedTracks.map((track) => track.title), ["Alpha"]);
  assert.equal(individualBrief.source.durationSeconds, undefined);
  const individualReply = { ...creativeReply, sourceSnapshot: individualBrief.sourceSnapshot, briefId: individualBrief.briefId, metadataType: "individual", title: "Steel Pulse" };
  const individualPreview = await metadata.importCreativeMetadata({ ...individual, raw: JSON.stringify(individualReply) });
  assert.equal(individualPreview.chapters, "");
  assert.deepEqual(individualPreview.description.match(/Music for /g), ["Music for "]);
  await assert.rejects(() => metadata.approve({ ...individual, ...individualPreview, description: `${individualPreview.description}\n\nMusic for the night.` }), /exactly one/);
  assert.equal((await metadata.approve({ ...individual, ...individualPreview })).sourceFingerprint.length, 64);
  await writeFile(path.join(output, recordings[0].filename), "changed synthetic recording");
  await assert.rejects(() => metadata.importCreativeMetadata({ ...individual, raw: JSON.stringify(individualReply) }), /saved information changed/);
  await assert.rejects(() => metadata.importCreativeMetadata({ ...individual, trackId: project.tracks[1].id, raw: JSON.stringify(individualReply) }), /saved information changed/);
  await library.update(recordings[0].id, { reviewStatus: "Unreviewed" }); await assert.rejects(() => metadata.generate({ projectId: project.id, mixId: mix.id, sourceFilename }), /verified chapter.*unreviewed/i);
  await library.update(recordings[0].id, { reviewStatus: "Reject" }); await assert.rejects(() => metadata.generate({ projectId: project.id, mixId: mix.id, sourceFilename }), /verified chapter.*rejected/i);
  await library.update(recordings[0].id, { reviewStatus: "Keep" }); assert.match((await metadata.generate({ projectId: project.id, mixId: mix.id, sourceFilename })).chapters, /00:00 Alpha/);
  const chapterless = new YouTubeMetadataService({ store: metadata.store, projects, library, mixStore, uploadService, compilationVideoService: { getExportProvenance: () => undefined } });
  assert.match((await chapterless.resolveCompilationSelection(sourceFilename)).message, /incomplete provenance/);
  const acceptedFallback = await chapterless.generate({ projectId: project.id, mixId: mix.id, sourceFilename }); assert.equal(acceptedFallback.chapters, ""); assert.deepEqual(acceptedFallback.reviewEvidence.map((item) => item.state), ["accepted", "accepted", "accepted"]);
  await library.update(recordings[0].id, { reviewStatus: "Unreviewed" }); const unreviewedFallback = await chapterless.generate({ projectId: project.id, mixId: mix.id, sourceFilename }); assert.equal(unreviewedFallback.chapters, ""); assert.match(unreviewedFallback.warnings.join(" "), new RegExp(`${recordings[0].id}.*unreviewed`, "i"));
  const staleSnapshot = unreviewedFallback.inputSnapshot; await library.update(recordings[0].id, { reviewStatus: "Keep" }); const reviewedFallback = await chapterless.generate({ projectId: project.id, mixId: mix.id, sourceFilename }); assert.notEqual(reviewedFallback.inputSnapshot, staleSnapshot); await assert.rejects(() => chapterless.approve({ projectId: project.id, mixId: mix.id, sourceFilename, inputSnapshot: staleSnapshot, title: unreviewedFallback.title, description: unreviewedFallback.description, tags: unreviewedFallback.tags }), /changed/);
  await library.update(recordings[0].id, { reviewStatus: "Reject" }); await assert.rejects(() => chapterless.generate({ projectId: project.id, mixId: mix.id, sourceFilename }), /explicitly rejected.*rejected/i); await library.update(recordings[0].id, { reviewStatus: "Keep" });
  await library.delete(recordings[1].id); const missingFallback = await chapterless.generate({ projectId: project.id, mixId: mix.id, sourceFilename }); assert.equal(missingFallback.chapters, ""); assert.match(missingFallback.warnings.join(" "), new RegExp(`${recordings[1].id}.*missing library record`, "i"));
  await assert.rejects(() => metadata.generate({ projectId: "missing", mixId: mix.id, sourceFilename }), (error) => error instanceof ProjectNotFoundError && error.statusCode === 404);
  await writeFile(path.join(sourceDirectory, sourceFilename), "changed source"); await assert.rejects(() => metadata.generate({ projectId: project.id, mixId: mix.id, sourceFilename }), /fingerprint conflicts with its saved provenance/);
  await assert.rejects(() => metadata.resolveCompilationSelection(sourceFilename), /fingerprint conflicts/);
  await writeFile(path.join(sourceDirectory, sourceFilename), "synthetic completed mp4");
  const duplicate = await mixStore.create({ title: "Duplicate WAV association", trackIds: mix.trackIds, crossfadeSeconds: 0 });
  await mixStore.recordExport(duplicate.id, { filename: "synthetic.wav", snapshot: "other", timeline });
  const ambiguous = await metadata.resolveCompilationSelection(sourceFilename);
  assert.equal(ambiguous.projectId, undefined);
  assert.match(ambiguous.message, /2 saved WAV export records/);
});
