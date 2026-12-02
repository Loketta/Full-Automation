import {
  buildPaidGenerationConfirmation,
  configurePlannedTrackMessage,
  generationSnapshot,
  hasUnsavedPlannedTrackChanges,
  plannedTrackDraft,
  showPlannedTrackMessage,
} from "./planned-track-state.js";
import { batchSelectionUiState, buildBatchConfirmation, buildBatchSnapshot, describeBatch, isBatchEligibleTrack, reconcileBatchSelection, updateBatchSelection } from "./batch-state.js";
import { buildRegenerationConfirmation, formatProjectProgress, hasSubstantivePromptRevision } from "./regeneration-state.js";
import { buildVideoConfirmation } from "./video-state.js";
import { addAcceptedProjectRecordings, addRecordingToMix, buildMixConfirmation, buildMixTrackViewModels, describeMixDuration, formatMixDuration, removeMixTrackId } from "./mix-state.js";
import { buildProjectTrackOverview, focusPlannedTrack } from "./project-overview.js";
import { buildAppendConfirmation } from "./project-plan-state.js";
import { buildCompilationVideoConfirmation, formatCompilationDuration } from "./compilation-video-state.js";
import { buildYouTubeUploadConfirmation, formatUploadBytes, formatUploadDuration } from "./youtube-upload-state.js";

const form = document.querySelector("#generate-form");
const prompt = document.querySelector("#prompt");
const button = document.querySelector("#generate-button");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const player = document.querySelector("#player");
const volume = document.querySelector("#volume");
const volumeValue = document.querySelector("#volume-value");
const download = document.querySelector("#download");
const trackList = document.querySelector("#track-list");
const libraryStatus = document.querySelector("#library-status");
const refreshLibrary = document.querySelector("#refresh-library");
const createProjectForm = document.querySelector("#create-project-form");
const importProjectForm = document.querySelector("#import-project-form");
const projectFile = document.querySelector("#project-file");
const projectImportMode = document.querySelector("#project-import-mode");
const projectImportDestination = document.querySelector("#project-import-destination");
const projectImportPreview = document.querySelector("#project-import-preview");
const projectStatus = document.querySelector("#project-status");
const projectSelect = document.querySelector("#project-select");
const projectWorkspace = document.querySelector("#project-workspace");
const trackOverviewGroups = document.querySelector("#track-overview-groups");
const overviewBatchCount = document.querySelector("#overview-batch-count");
const overviewGenerateBatchButton = document.querySelector("#overview-generate-batch");
const overviewClearBatchButton = document.querySelector("#overview-clear-batch");
const projectName = document.querySelector("#project-name");
const projectTheme = document.querySelector("#project-theme");
const projectThematicOpening = document.querySelector("#project-thematic-opening");
const projectCreated = document.querySelector("#project-created");
const projectPlanningMetadata = document.querySelector("#project-planning-metadata");
const exportProjectPlanButton = document.querySelector("#export-project-plan");
const plannedTrackList = document.querySelector("#planned-track-list");
const addPlannedTrackForm = document.querySelector("#add-planned-track-form");
const generateBatchButton = document.querySelector("#generate-batch");
const stopBatchButton = document.querySelector("#stop-batch");
const batchStatus = document.querySelector("#batch-status");
const batchCompleted = document.querySelector("#batch-completed");
const projectProgress = document.querySelector("#project-progress");
const availablePlanList = document.querySelector("#available-plan-list");
const availablePlanStatus = document.querySelector("#available-plan-status");
const mixSelect = document.querySelector("#mix-select");
const mixTitle = document.querySelector("#mix-title");
const mixCrossfade = document.querySelector("#mix-crossfade");
const mixRecordingFilter = document.querySelector("#mix-recording-filter");
const mixRecordingList = document.querySelector("#mix-recording-list");
const mixTrackList = document.querySelector("#mix-track-list");
const mixDurationPreview = document.querySelector("#mix-duration-preview");
const mixStatus = document.querySelector("#mix-status");
const mixPlanDetails = document.querySelector("#mix-plan-details");
const compilationMaster = document.querySelector("#compilation-master");
const compilationAsset = document.querySelector("#compilation-asset");
const compilationAssetDrop = document.querySelector("#compilation-asset-drop");
const compilationAssetFile = document.querySelector("#compilation-asset-file");
const compilationAssetImportStatus = document.querySelector("#compilation-asset-import-status");
const compilationTitle = document.querySelector("#compilation-title");
const compilationRefresh = document.querySelector("#compilation-refresh");
const compilationPlanButton = document.querySelector("#compilation-plan");
const compilationPlanDetails = document.querySelector("#compilation-plan-details");
const compilationStatus = document.querySelector("#compilation-status");
const compilationRecoveryMix = document.querySelector("#compilation-recovery-mix");
const compilationRecoveryPlanButton = document.querySelector("#compilation-recovery-plan");
const compilationVideoRecoveryPlanButton = document.querySelector("#compilation-video-recovery-plan");
const compilationRecoveryDetails = document.querySelector("#compilation-recovery-details");
const youtubeChannel = document.querySelector("#youtube-channel");
const youtubeConnect = document.querySelector("#youtube-connect");
const youtubeDisconnect = document.querySelector("#youtube-disconnect");
const youtubeStatus = document.querySelector("#youtube-status");
const youtubeUploadSource = document.querySelector("#youtube-upload-source");
const thumbnailTools = document.querySelector("#thumbnail-tools");
const thumbnailCurrent = document.querySelector("#thumbnail-current");
const thumbnailStatus = document.querySelector("#thumbnail-status");
const thumbnailAutomatic = document.querySelector("#thumbnail-automatic");
const thumbnailTime = document.querySelector("#thumbnail-time");
const thumbnailPreview = document.querySelector("#thumbnail-preview");
const thumbnailCandidate = document.querySelector("#thumbnail-candidate");
const thumbnailDrop = document.querySelector("#thumbnail-drop");
const thumbnailFile = document.querySelector("#thumbnail-file");
const youtubeUploadTitle = document.querySelector("#youtube-upload-title");
const youtubeUploadDescription = document.querySelector("#youtube-upload-description");
const youtubeUploadTags = document.querySelector("#youtube-upload-tags");
const youtubeUploadPlanButton = document.querySelector("#youtube-upload-plan");
const youtubeUploadPlanDetails = document.querySelector("#youtube-upload-plan-details");
const youtubeUploadStatus = document.querySelector("#youtube-upload-status");
const youtubeUploadRecords = document.querySelector("#youtube-upload-records");
const youtubeStyleImport = document.querySelector("#youtube-style-import");
const youtubeStyleRefresh = document.querySelector("#youtube-style-refresh");
const youtubeStyleSave = document.querySelector("#youtube-style-save");
const youtubeAnalysisExport = document.querySelector("#youtube-analysis-export");
const youtubeAnalysisFile = document.querySelector("#youtube-analysis-file");
const youtubeStyleStatus = document.querySelector("#youtube-style-status");
const youtubeStyleSources = document.querySelector("#youtube-style-sources");
const youtubeStyleFields = { titleTemplate: document.querySelector("#youtube-style-title-template"), compilationTitleTemplate: document.querySelector("#youtube-style-compilation-template"), individualTrackTitleTemplate: document.querySelector("#youtube-style-track-template"), introduction: document.querySelector("#youtube-style-introduction"), aiProductionCredit: document.querySelector("#youtube-style-ai-credit"), reusableText: document.querySelector("#youtube-style-reusable"), footer: document.querySelector("#youtube-style-footer"), links: document.querySelector("#youtube-style-links"), genreVocabulary: document.querySelector("#youtube-style-genres"), durationTerminology: document.querySelector("#youtube-style-duration-terms"), tags: document.querySelector("#youtube-style-tags"), hashtags: document.querySelector("#youtube-style-hashtags"), thumbnailBranding: document.querySelector("#youtube-style-thumbnail") };
const youtubeAnalysisProposal = document.querySelector("#youtube-analysis-proposal");
const youtubeAnalysisReport = document.querySelector("#youtube-analysis-report");
const youtubeAnalysisProfilePreview = document.querySelector("#youtube-analysis-profile-preview");
const youtubeAnalysisAccept = document.querySelector("#youtube-analysis-accept");
const youtubeMetadataProject = document.querySelector("#youtube-metadata-project");
const youtubeMetadataKind = document.querySelector("#youtube-metadata-kind");
const youtubeMetadataTrack = document.querySelector("#youtube-metadata-track");
const youtubeMetadataMix = document.querySelector("#youtube-metadata-mix");
const youtubeMetadataSource = document.querySelector("#youtube-metadata-source");
const youtubeMetadataRefresh = document.querySelector("#youtube-metadata-refresh");
const youtubeMetadataSwitch = document.querySelector("#youtube-metadata-switch");
const youtubeMetadataAssetsStatus = document.querySelector("#youtube-metadata-assets-status");
const youtubeMetadataAssociation = document.querySelector("#youtube-metadata-association");
const youtubeMetadataGenerate = document.querySelector("#youtube-metadata-generate");
const youtubeCreativeExport = document.querySelector("#youtube-creative-export");
const youtubeCreativeFile = document.querySelector("#youtube-creative-file");
const youtubeCreativeDrop = document.querySelector("#youtube-creative-drop");
const youtubeCreativeStatus = document.querySelector("#youtube-creative-status");
const youtubeCreativeSource = document.querySelector("#youtube-creative-source");
const youtubeMetadataMode = document.querySelector("#youtube-metadata-mode");
youtubeStyleFields.mandatoryTags = document.querySelector("#youtube-style-mandatory-tags");
youtubeStyleFields.mandatoryHashtags = document.querySelector("#youtube-style-mandatory-hashtags");
const youtubeMetadataTitle = document.querySelector("#youtube-metadata-title");
const youtubeMetadataDescription = document.querySelector("#youtube-metadata-description");
const youtubeMetadataTags = document.querySelector("#youtube-metadata-tags");
const youtubeChapterPreview = document.querySelector("#youtube-chapter-preview");
const youtubeMetadataAnalysis = document.querySelector("#youtube-metadata-analysis");
const youtubeLinkRepair = document.querySelector("#youtube-link-repair");
const youtubeMetadataApprove = document.querySelector("#youtube-metadata-approve");
const youtubeMetadataUse = document.querySelector("#youtube-metadata-use");
const youtubeMetadataStatus = document.querySelector("#youtube-metadata-status");
let projects = [];
let libraryTracks = [];
let mixes = [];
let mixTrackIds = [];
let currentMixId = "";
let approvedMixPlan;
let mixRecordingDetails = [];
let mixPreviewRequest = 0;
let mixPreviewTimer;
let activeBatchId;
let batchPollTimer;
let selectedBatchProjectId = "";
let selectedBatchTrackIds = [];
let batchActionsBlocked = false;
let approvedCompilationPlan;
let approvedMasterRecovery;
let approvedVideoRecovery;
let youtubeAuthPoll;
let approvedYouTubeUploadPlan;
let thumbnailRevision = 0;
let youtubeUploadPoll;
let generatedYouTubeMetadata;
let metadataSelectionRevision = 0;
let pendingCompilationFilename;
let uploadSourceRequestId = 0;
let appliedUploadSourceRequestId = 0;
let proposedYouTubeStyle;
let currentYoutubeGenreProfiles = [];
let approvedProjectImport;

player.volume = Number(volume.value);
volume.addEventListener("input", () => {
  player.volume = Number(volume.value);
  volumeValue.value = `${Math.round(player.volume * 100)}%`;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const approved = window.confirm("This makes one paid Lyria 3.5 request. Generate now?");
  if (!approved) {
    status.textContent = "Generation cancelled. No API request was made.";
    return;
  }

  button.disabled = true;
  prompt.disabled = true;
  result.hidden = true;
  status.textContent = "Generating one track… this may take a few minutes. Please keep this page open.";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: prompt.value }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Generation failed.");

    player.src = data.audioUrl;
    download.href = data.audioUrl;
    download.download = data.filename;
    result.hidden = false;
    status.textContent = data.warning || "Track saved locally. Preview it below or download the MP3.";
    await loadLibrary();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
    prompt.disabled = false;
  }
});

refreshLibrary.addEventListener("click", loadLibrary);
loadLibrary();
loadProjects();
loadProjectPlans();
loadMixes();
loadCompilationSources();
loadYouTubeConnection();
loadYouTubeUploads();
loadYouTubeMetadata();

compilationRefresh.addEventListener("click", () => loadCompilationSources());
compilationAssetFile.addEventListener("change", () => importCompilationAsset(compilationAssetFile.files));
compilationAssetDrop.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  const files = [...event.dataTransfer.items].filter((item) => item.kind === "file");
  const supported = !compilationAssetFile.disabled && files.length === 1 &&
    (!files[0].type || ["video/mp4", "application/octet-stream"].includes(files[0].type));
  event.dataTransfer.dropEffect = supported ? "copy" : "none";
  compilationAssetDrop.classList.toggle("is-dragging", supported);
});
compilationAssetDrop.addEventListener("dragleave", (event) => {
  if (!compilationAssetDrop.contains(event.relatedTarget)) compilationAssetDrop.classList.remove("is-dragging");
});
compilationAssetDrop.addEventListener("drop", (event) => {
  event.preventDefault();
  compilationAssetDrop.classList.remove("is-dragging");
  importCompilationAsset(event.dataTransfer.files);
});
for (const input of [compilationMaster, compilationAsset, compilationTitle]) input.addEventListener("input", invalidateCompilationPlan);
compilationPlanButton.addEventListener("click", reviewCompilationPlan);
compilationRecoveryPlanButton.addEventListener("click", reviewMasterRecovery);
compilationVideoRecoveryPlanButton.addEventListener("click", reviewVideoRecovery);
youtubeConnect.addEventListener("click", connectYouTube);
youtubeDisconnect.addEventListener("click", disconnectYouTube);
youtubeUploadPlanButton.addEventListener("click", reviewYouTubeUploadPlan);
youtubeStyleImport.addEventListener("click", importYouTubeStyle);
youtubeStyleRefresh.addEventListener("click", importYouTubeStyle);
youtubeStyleSave.addEventListener("click", saveYouTubeStyle);
youtubeAnalysisExport.addEventListener("click", exportYouTubeAnalysisMetadata);
youtubeAnalysisFile.addEventListener("change", importYouTubeStyleAnalysis);
youtubeAnalysisAccept.addEventListener("click", acceptYouTubeStyleProposal);
youtubeMetadataGenerate.addEventListener("click", generateYouTubeMetadata);
youtubeCreativeExport.addEventListener("click", exportCreativeBrief);
youtubeCreativeFile.addEventListener("change", () => importCreativeMetadata(youtubeCreativeFile.files));
youtubeCreativeDrop.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  const canDrop = !youtubeCreativeFile.disabled;
  event.dataTransfer.dropEffect = canDrop ? "copy" : "none";
  youtubeCreativeDrop.classList.toggle("is-dragging", canDrop);
});
youtubeCreativeDrop.addEventListener("dragleave", (event) => {
  if (!youtubeCreativeDrop.contains(event.relatedTarget)) youtubeCreativeDrop.classList.remove("is-dragging");
});
youtubeCreativeDrop.addEventListener("drop", (event) => {
  event.preventDefault();
  youtubeCreativeDrop.classList.remove("is-dragging");
  importCreativeMetadata(event.dataTransfer.files);
});
youtubeLinkRepair.addEventListener("click", reviewProjectMixLinkRepair);
youtubeMetadataApprove.addEventListener("click", approveYouTubeMetadata);
youtubeMetadataUse.addEventListener("click", useYouTubeMetadata);
for (const field of [youtubeMetadataTitle, youtubeMetadataDescription, youtubeMetadataTags]) {
  field.addEventListener("input", () => {
    if (generatedYouTubeMetadata?.mode === "creative") youtubeMetadataUse.disabled = true;
  });
}
for (const field of [youtubeMetadataKind, youtubeMetadataProject, youtubeMetadataTrack, youtubeMetadataMix, youtubeMetadataSource]) {
  field.addEventListener("input", () => {
    refreshYouTubeMetadataSelectors();
    invalidateYouTubeMetadata();
    if (field === youtubeMetadataSource || field === youtubeMetadataKind) resolveYouTubeCompilationSelection();
  });
}
youtubeMetadataRefresh.addEventListener("click", refreshYouTubeMetadataAssets);
youtubeMetadataSwitch.addEventListener("click", () => {
  if (pendingCompilationFilename && window.confirm("Switch to the new compilation? The current text stays visible, but you must generate metadata again before approval.")) {
    selectRenderedCompilation(pendingCompilationFilename);
  }
});
for (const input of [youtubeUploadSource, youtubeUploadTitle, youtubeUploadDescription, youtubeUploadTags]) input.addEventListener("input", () => { approvedYouTubeUploadPlan = undefined; youtubeUploadPlanDetails.replaceChildren(); });
youtubeUploadSource.addEventListener("input", loadSelectedThumbnail);
thumbnailAutomatic.addEventListener("click", () => runThumbnailAction("automatic"));
thumbnailPreview.addEventListener("click", () => {
  if (!thumbnailTime.value || !thumbnailTime.validity.valid) {
    thumbnailStatus.textContent = "Enter a frame timestamp within the completed video.";
    return;
  }
  runThumbnailAction("preview", { timestamp: thumbnailTime.valueAsNumber });
});
thumbnailFile.addEventListener("change", () => importThumbnailImage(thumbnailFile.files));
thumbnailDrop.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = thumbnailFile.disabled ? "none" : "copy";
  thumbnailDrop.classList.toggle("is-dragging", !thumbnailFile.disabled);
});
thumbnailDrop.addEventListener("dragleave", (event) => {
  if (!thumbnailDrop.contains(event.relatedTarget)) thumbnailDrop.classList.remove("is-dragging");
});
thumbnailDrop.addEventListener("drop", (event) => {
  event.preventDefault();
  thumbnailDrop.classList.remove("is-dragging");
  importThumbnailImage(event.dataTransfer.files);
});
window.addEventListener("message", (event) => {
  if (event.origin === window.location.origin && event.data?.type === "youtube-oauth-complete") {
    clearInterval(youtubeAuthPoll); youtubeAuthPoll = undefined; loadYouTubeConnection();
  }
});

async function loadLibrary() {
  libraryStatus.textContent = "Loading tracks…";
  try {
    const response = await fetch("/api/tracks");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load the track library.");
    libraryTracks = data.tracks;
    renderTracks(data.tracks);
    renderMixTrackOptions();
    loadMixRecordingDetails();
    libraryStatus.textContent = data.tracks.length
      ? `${data.tracks.length} track${data.tracks.length === 1 ? "" : "s"} saved locally.`
      : "No tracks yet. Generate one above or add MP3 files to the output folder and restart the app.";
  } catch (error) {
    libraryStatus.textContent = error.message;
  }
}

function renderTracks(tracks) {
  trackList.replaceChildren();
  for (const track of tracks) trackList.append(createTrackCard(track));
}

function createTrackCard(track) {
  const card = document.createElement("article");
  card.className = "track-card";

  const title = document.createElement("input");
  title.className = "track-title";
  title.value = track.title;
  title.maxLength = 120;
  title.setAttribute("aria-label", `Title for ${track.title}`);

  const saveTitle = document.createElement("button");
  saveTitle.type = "button";
  saveTitle.className = "secondary compact";
  saveTitle.textContent = "Save title";
  saveTitle.addEventListener("click", async () => {
    await updateTrack(track.id, { title: title.value }, card);
  });

  const statusLabel = document.createElement("label");
  statusLabel.textContent = "Review status";
  const reviewStatus = document.createElement("select");
  for (const value of ["Unreviewed", "Keep", "Reject"]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    option.selected = value === track.reviewStatus;
    reviewStatus.append(option);
  }
  reviewStatus.addEventListener("change", async () => {
    await updateTrack(track.id, { reviewStatus: reviewStatus.value }, card);
  });
  statusLabel.append(reviewStatus);

  const created = document.createElement("p");
  created.className = "track-meta";
  created.textContent = `Created ${new Date(track.createdAt).toLocaleString()} · ${track.filename}`;

  const promptLabel = document.createElement("p");
  promptLabel.className = "prompt-label";
  promptLabel.textContent = "Original prompt";
  const originalPrompt = document.createElement("p");
  originalPrompt.className = "original-prompt";
  originalPrompt.textContent = track.prompt;

  const audio = document.createElement("audio");
  audio.controls = true;
  audio.preload = "metadata";
  audio.volume = 0.5;
  audio.src = `/audio/${encodeURIComponent(track.filename)}`;

  const actions = document.createElement("div");
  actions.className = "track-actions";
  const downloadTrack = document.createElement("a");
  downloadTrack.className = "download compact";
  downloadTrack.href = audio.src;
  downloadTrack.download = track.filename;
  downloadTrack.textContent = "Download";
  const deleteTrack = document.createElement("button");
  deleteTrack.type = "button";
  deleteTrack.className = "danger compact";
  deleteTrack.textContent = "Delete permanently";
  deleteTrack.addEventListener("click", async () => {
    if (!window.confirm(`Permanently delete “${track.title}” and its MP3? This cannot be undone.`)) return;
    const response = await fetch(`/api/tracks/${encodeURIComponent(track.id)}`, { method: "DELETE" });
    const data = await response.json();
    if (response.ok) {
      await Promise.all([loadLibrary(), loadProjects(projectSelect.value)]);
      if (data.warning) libraryStatus.textContent = data.warning;
      return;
    }
    showCardMessage(card, data.error || "Could not delete track.");
  });
  const createVideo = document.createElement("button");
  createVideo.type = "button";
  createVideo.className = "secondary compact";
  createVideo.textContent = "Create video";
  createVideo.addEventListener("click", () => showVideoCreator(card, track, createVideo));
  actions.append(downloadTrack, createVideo, deleteTrack);

  const titleRow = document.createElement("div");
  titleRow.className = "title-row";
  titleRow.append(title, saveTitle);
  card.append(titleRow, statusLabel, created, promptLabel, originalPrompt, audio, actions);
  return card;
}

async function showVideoCreator(card, track, trigger) {
  trigger.disabled = true;
  let panel = card.querySelector(".video-creator");
  if (!panel) {
    panel = document.createElement("div");
    panel.className = "video-creator";
    card.append(panel);
  }
  panel.replaceChildren();
  const message = document.createElement("p");
  message.className = "card-message";
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");
  message.textContent = "Loading local visual assets…";
  panel.append(message);
  try {
    const data = await apiJson("/api/video-assets");
    if (!data.status.available) throw new Error(data.status.error);
    if (!data.assets.length) throw new Error("No MP4 visual assets found. Copy the Harbour Docks master into output/visual-assets and try again.");

    const recording = document.createElement("p");
    recording.textContent = `Recording: ${track.title} (${track.filename})`;
    const assetLabel = document.createElement("label");
    assetLabel.textContent = "Looping animation";
    const assetSelect = document.createElement("select");
    assetSelect.append(new Option("Choose an animation", ""));
    for (const asset of data.assets) assetSelect.append(new Option(asset.filename, asset.filename));
    assetLabel.append(assetSelect);
    const preview = document.createElement("div");
    preview.className = "video-plan";
    const render = actionButton("Render MP4", "compact", async () => {
      const plan = render.videoPlan;
      if (!plan) return;
      if (!window.confirm(buildVideoConfirmation(plan))) {
        message.textContent = "Video export cancelled. FFmpeg was not started.";
        return;
      }
      render.disabled = true;
      assetSelect.disabled = true;
      message.textContent = "Rendering locally with FFmpeg… The complete MP3 and animation remain unchanged.";
      try {
        const result = await apiJson("/api/videos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trackId: track.id,
            assetFilename: plan.asset.filename,
            outputFilename: plan.outputFilename,
          }),
        });
        const link = document.createElement("a");
        link.className = "download compact";
        link.href = result.video.downloadUrl;
        link.download = result.video.filename;
        link.textContent = `Download ${result.video.filename}`;
        preview.replaceChildren(link);
        message.textContent = "Video export completed and was saved locally.";
      } catch (error) {
        message.textContent = error.message;
        render.disabled = false;
        assetSelect.disabled = false;
      }
    });
    render.disabled = true;
    assetSelect.addEventListener("change", async () => {
      render.videoPlan = undefined;
      render.disabled = true;
      preview.replaceChildren();
      if (!assetSelect.value) return;
      message.textContent = "Validating inputs and choosing a safe output filename…";
      try {
        const planned = await apiJson("/api/videos/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ trackId: track.id, assetFilename: assetSelect.value }),
        });
        render.videoPlan = planned.plan;
        const details = document.createElement("p");
        details.textContent = `Recording: ${planned.plan.track.filename} · Animation: ${planned.plan.asset.filename} · Output: ${planned.plan.outputFilename}`;
        preview.replaceChildren(details);
        render.disabled = false;
        message.textContent = "Review the recording, animation, and output filename, then explicitly start the local render.";
      } catch (error) {
        message.textContent = error.message;
      }
    });
    message.textContent = "Choose a local MP4 animation.";
    panel.prepend(recording, assetLabel, preview, render);
  } catch (error) {
    message.textContent = error.message;
  } finally {
    trigger.disabled = false;
  }
}

async function updateTrack(id, changes, card) {
  const response = await fetch(`/api/tracks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  const data = await response.json();
  if (!response.ok) return showCardMessage(card, data.error || "Could not update track.");
  showCardMessage(card, "Saved.");
  if (Object.hasOwn(changes, "reviewStatus")) await loadProjects(projectSelect.value);
}

function showCardMessage(card, message) {
  let element = card.querySelector(".card-message");
  if (!element) {
    element = document.createElement("p");
    element.className = "card-message";
    card.append(element);
  }
  element.textContent = message;
}

createProjectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await apiJson("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: document.querySelector("#new-project-name").value,
        theme: document.querySelector("#new-project-theme").value,
      }),
    });
    createProjectForm.reset();
    await loadProjects(data.project.id);
    projectStatus.textContent = "Project created locally.";
  } catch (error) {
    projectStatus.textContent = error.message;
  }
});

importProjectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  approvedProjectImport = undefined; projectImportPreview.hidden = true; projectImportPreview.replaceChildren();
  const file = projectFile.files[0];
  if (!file) return;
  if (file.size > 128 * 1024) {
    projectStatus.textContent = "Import must be 128 KB or smaller.";
    return;
  }
  try {
    const parsed = JSON.parse(await file.text());
    const append = projectImportMode.value === "append"; const destinationId = projectImportDestination.value;
    if (append && !destinationId) throw new Error("Choose the destination project before previewing an expansion.");
    const endpoint = append ? `/api/projects/${encodeURIComponent(destinationId)}/append-file/preview` : "/api/projects/import/preview";
    const data = await apiJson(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: file.name, plan: parsed }),
    });
    approvedProjectImport = { mode: append ? "append" : "new", destinationId, filename: file.name, plan: parsed, snapshot: data.preview.snapshot };
    renderProjectImportPreview(data.preview);
    projectStatus.textContent = "Plan validated. Review every track and warning before explicitly creating the project.";
  } catch (error) {
    projectStatus.textContent = error instanceof SyntaxError ? `Invalid JSON: ${error.message}` : error.message;
  }
});

function renderProjectImportPreview(preview) {
  projectImportPreview.hidden = false; projectImportPreview.replaceChildren();
  const plan = preview.plan ?? approvedProjectImport.plan; const heading = document.createElement("h4"); heading.textContent = plan.name;
  const theme = document.createElement("p"); theme.textContent = plan.theme;
  const opening = document.createElement("p"); opening.textContent = plan.thematicOpening ? `YouTube opening: ${plan.thematicOpening}` : "YouTube opening: not supplied.";
  const append = Boolean(preview.destination); const summary = document.createElement("p"); summary.textContent = append ? `Destination: ${preview.destination.name} · ${preview.destination.existingTrackCount} existing + ${preview.incomingTrackCount} incoming = ${preview.resultingTrackCount} planned tracks. Existing project metadata, tracks, recordings, review statuses and order will be preserved.` : `${preview.trackCount} tracks · Energy: ${preview.energyDistribution.high} high, ${preview.energyDistribution.moderate} moderate, ${preview.energyDistribution.low} low${plan.targetDurationMinutes ? ` · Planned target: ${plan.targetDurationMinutes} minutes` : ""}. Planned duration is not evidence of actual or accepted recording duration.`;
  projectImportPreview.append(heading, theme, opening, summary);
  for (const warningText of preview.warnings) { const warning = document.createElement("p"); warning.className = "warning"; warning.textContent = warningText; projectImportPreview.append(warning); }
  const tracks = preview.tracks ?? plan.tracks; const list = document.createElement("ol"); for (const track of tracks) { const item = document.createElement("li"); item.textContent = `${track.title} — ${track.direction}${track.energy ? ` — ${track.energy}` : ""}${track.tempo ? ` — ${track.tempo.minBpm}${track.tempo.maxBpm !== track.tempo.minBpm ? `–${track.tempo.maxBpm}` : ""} BPM` : ""}`; list.append(item); } projectImportPreview.append(list);
  const confirm = document.createElement("button"); confirm.type = "button"; confirm.textContent = append ? "Append reviewed tracks" : "Create imported project"; confirm.addEventListener("click", confirmProjectImport); projectImportPreview.append(confirm);
}

async function confirmProjectImport(event) {
  if (!approvedProjectImport) return; const append = approvedProjectImport.mode === "append"; const destination = projects.find((project) => project.id === approvedProjectImport.destinationId); const confirmation = append ? `Append ${approvedProjectImport.plan.tracks.length} reviewed pending tracks to “${destination?.name ?? "the selected project"}”? Existing tracks, recordings, statuses, order and project metadata remain unchanged. No paid request will be made.` : `Create “${approvedProjectImport.plan.name}” with ${approvedProjectImport.plan.tracks.length} pending tracks? This imports planning data only and makes no paid request.`; if (!window.confirm(confirmation)) return;
  event.currentTarget.disabled = true;
  try { const endpoint = append ? `/api/projects/${encodeURIComponent(approvedProjectImport.destinationId)}/append-file` : "/api/projects/import"; const data = await apiJson(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(approvedProjectImport) }); const project = data.project; approvedProjectImport = undefined; importProjectForm.reset(); projectImportMode.value = "new"; syncProjectImportMode(); projectImportPreview.hidden = true; projectImportPreview.replaceChildren(); await loadProjects(project.id); projectStatus.textContent = append ? "Expansion appended atomically. Existing recordings and project metadata were preserved; no music was generated." : "Project imported locally. No music was generated, rendered, or uploaded."; }
  catch (error) { projectStatus.textContent = error.message; event.currentTarget.disabled = false; }
}

async function exportSelectedProjectPlan() {
  const project = projects.find((item) => item.id === projectSelect.value); if (!project) return;
  try { const plan = await apiJson(`/api/projects/${encodeURIComponent(project.id)}/export-plan`); const url = URL.createObjectURL(new Blob([`${JSON.stringify(plan, null, 2)}\n`], { type: "application/json" })); const link = document.createElement("a"); link.href = url; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project"}.json`; link.click(); URL.revokeObjectURL(url); projectStatus.textContent = "Planning data exported. Credentials, audio, upload records and machine-specific state were excluded."; }
  catch (error) { projectStatus.textContent = error.message; }
}

function renderProjectPlanningMetadata(project) {
  const parts = [];
  if (project.genres?.length) parts.push(`Genres: ${project.genres.join(", ")}`);
  if (project.moods?.length) parts.push(`Moods: ${project.moods.join(", ")}`);
  if (project.targetDurationMinutes) parts.push(`Planned duration target: ${project.targetDurationMinutes} minutes (not measured readiness)`);
  if (project.arrangementNotes) parts.push(`Arrangement notes: ${project.arrangementNotes}`);
  projectPlanningMetadata.hidden = !parts.length; projectPlanningMetadata.textContent = parts.join(" · ");
}

function describeTrackPlanning(track) {
  const parts = [];
  if (track.energy) parts.push(`Planned energy: ${track.energy}`);
  if (track.tempo) parts.push(`Planned tempo: ${track.tempo.minBpm}${track.tempo.maxBpm !== track.tempo.minBpm ? `–${track.tempo.maxBpm}` : ""} BPM`);
  if (track.musicalKey) parts.push(`Planned key: ${track.musicalKey}`);
  if (track.arrangementNotes) parts.push(`Arrangement: ${track.arrangementNotes}`);
  return parts.length ? `${parts.join(" · ")}. Planning metadata is not a verified property of the generated recording.` : "No optional musical-planning metadata.";
}

exportProjectPlanButton.addEventListener("click", exportSelectedProjectPlan);
projectImportMode.addEventListener("change", syncProjectImportMode);
function syncProjectImportMode() { projectImportDestination.disabled = projectImportMode.value !== "append"; approvedProjectImport = undefined; projectImportPreview.hidden = true; projectImportPreview.replaceChildren(); }

projectSelect.addEventListener("change", async () => {
  renderSelectedProject(projectSelect.value);
  await loadLatestBatch(projectSelect.value);
});

generateBatchButton.addEventListener("click", startBatch);
overviewGenerateBatchButton.addEventListener("click", startBatch);
overviewClearBatchButton.addEventListener("click", () => { selectedBatchTrackIds = []; syncBatchSelectionUi(); });
stopBatchButton.addEventListener("click", stopBatch);
mixSelect.addEventListener("change", () => selectMixDraft(mixSelect.value));
mixRecordingFilter.addEventListener("input", renderMixRecordingOptions);
document.querySelector("#mix-add-accepted").addEventListener("click", addAllAcceptedToMix);
document.querySelector("#mix-save").addEventListener("click", async () => {
  try { await saveMixDraft(); mixStatus.textContent = "Mix draft saved locally."; }
  catch (error) { mixStatus.textContent = error.message; }
});
document.querySelector("#mix-plan").addEventListener("click", reviewMixPlan);
mixTitle.addEventListener("input", () => invalidateMixPlan());
mixCrossfade.addEventListener("input", () => invalidateMixPlan(true));

document.querySelector("#save-project").addEventListener("click", async () => {
  if (!projectSelect.value) return;
  try {
    await apiJson(`/api/projects/${encodeURIComponent(projectSelect.value)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: projectName.value, theme: projectTheme.value, thematicOpening: projectThematicOpening.value }),
    });
    await loadProjects(projectSelect.value);
    projectStatus.textContent = "Project details saved.";
  } catch (error) {
    projectStatus.textContent = error.message;
  }
});

document.querySelector("#delete-project").addEventListener("click", async () => {
  const project = projects.find((candidate) => candidate.id === projectSelect.value);
  if (!project) return;
  if (!window.confirm(`Delete project “${project.name}”? Generated MP3s will remain in the Track Library.`)) return;
  try {
    const data = await apiJson(`/api/projects/${encodeURIComponent(project.id)}`, { method: "DELETE" });
    await Promise.all([loadProjects(), loadProjectPlans()]);
    projectStatus.textContent = data.message;
  } catch (error) {
    projectStatus.textContent = error.message;
  }
});

addPlannedTrackForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!projectSelect.value) return;
  try {
    await apiJson(`/api/projects/${encodeURIComponent(projectSelect.value)}/tracks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: document.querySelector("#planned-title").value,
        direction: document.querySelector("#planned-direction").value,
        prompt: document.querySelector("#planned-prompt").value,
      }),
    });
    addPlannedTrackForm.reset();
    await loadProjects(projectSelect.value);
    projectStatus.textContent = "Pending track added.";
  } catch (error) {
    projectStatus.textContent = error.message;
  }
});

async function loadProjectPlans() {
  availablePlanStatus.textContent = "Loading repository plans…";
  try {
    const data = await apiJson("/api/project-plans");
    availablePlanList.replaceChildren(...data.plans.map(createAvailablePlanCard));
    availablePlanStatus.textContent = data.plans.length
      ? `${data.plans.length} repository plan${data.plans.length === 1 ? "" : "s"} discovered.`
      : "No repository project plans are available.";
  } catch (error) { availablePlanStatus.textContent = error.message; }
}

function createAvailablePlanCard(plan) {
  const card = document.createElement("article");
  card.className = `available-plan-card${plan.valid ? "" : " invalid"}`;
  const heading = document.createElement("h4"); heading.textContent = plan.valid ? plan.name : plan.id;
  const details = document.createElement("p");
  details.textContent = plan.valid ? `${plan.theme} · ${plan.trackCount} planned track${plan.trackCount === 1 ? "" : "s"}` : plan.error;
  const state = document.createElement("p"); state.className = "status-badge"; state.textContent = plan.status;
  card.append(heading, details, state);
  if (plan.appendedTargets?.length) {
    const appended = document.createElement("p"); appended.className = "track-meta";
    appended.textContent = `This version is already appended to: ${plan.appendedTargets.map((target) => target.name).join(", ")}.`;
    card.append(appended);
  }
  if (plan.valid) {
    const actions = document.createElement("div"); actions.className = "track-actions";
    const action = actionButton("Import as New Project", "compact", () => importRepositoryPlan(plan.id, action));
    action.disabled = !plan.canImport;
    const append = actionButton("Append to Existing Project", "secondary compact", () => showAppendProjectPlan(card, plan));
    actions.append(action, append); card.append(actions);
  }
  return card;
}

function showAppendProjectPlan(card, plan) {
  card.querySelector(".append-plan-editor")?.remove();
  const editor = document.createElement("div"); editor.className = "append-plan-editor";
  const label = document.createElement("label"); label.textContent = "Destination project";
  const select = document.createElement("select"); select.setAttribute("aria-label", `Destination project for ${plan.name}`);
  select.append(new Option("Choose a project", ""));
  const appendedIds = new Set(plan.appendedTargets?.map((target) => target.id));
  for (const project of projects) {
    const option = new Option(project.name, project.id); option.disabled = appendedIds.has(project.id); select.append(option);
  }
  const review = actionButton("Review append summary", "compact", async () => {
    if (!select.value) { availablePlanStatus.textContent = "Choose a destination project before reviewing the append."; return; }
    review.disabled = true;
    try {
      const data = await apiJson(`/api/project-plans/${encodeURIComponent(plan.id)}/append-plan`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetProjectId: select.value }),
      });
      renderAppendApproval(editor, plan, data.approval);
      availablePlanStatus.textContent = "Review the append summary, then explicitly confirm.";
    } catch (error) { availablePlanStatus.textContent = error.message; }
    finally { review.disabled = false; }
  });
  label.append(select); editor.append(label, review); card.append(editor);
}

function renderAppendApproval(editor, plan, approval) {
  editor.querySelector(".append-plan-summary")?.remove();
  const summary = document.createElement("div"); summary.className = "append-plan-summary";
  const text = document.createElement("p");
  text.textContent = `${approval.planName}: add ${approval.trackCount} track${approval.trackCount === 1 ? "" : "s"} after ${approval.existingTrackCount} existing track${approval.existingTrackCount === 1 ? "" : "s"} in ${approval.targetProjectName}. Existing tracks and recordings remain unchanged.${approval.revised ? " This is a revised plan version." : ""}`;
  const confirm = actionButton("Confirm append", "compact", async () => {
    if (!window.confirm(buildAppendConfirmation(approval))) { availablePlanStatus.textContent = "Append cancelled. No project data changed."; return; }
    confirm.disabled = true;
    try {
      const data = await apiJson(`/api/project-plans/${encodeURIComponent(plan.id)}/append`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetProjectId: approval.targetProjectId, planFingerprint: approval.planFingerprint, projectSnapshot: approval.projectSnapshot }),
      });
      await Promise.all([loadProjects(data.project.id), loadProjectPlans()]);
      availablePlanStatus.textContent = `${approval.trackCount} pending track${approval.trackCount === 1 ? "" : "s"} appended. Existing recordings were unchanged; no music was generated.`;
    } catch (error) { availablePlanStatus.textContent = error.message; confirm.disabled = false; }
  });
  summary.append(text, confirm); editor.append(summary);
}

async function importRepositoryPlan(planId, button) {
  button.disabled = true;
  availablePlanStatus.textContent = "Importing the selected repository plan locally…";
  try {
    const data = await apiJson(`/api/project-plans/${encodeURIComponent(planId)}/import`, { method: "POST" });
    await Promise.all([loadProjects(data.project.id), loadProjectPlans()]);
    availablePlanStatus.textContent = "Project plan imported. No music was generated and no paid request was made.";
  } catch (error) { availablePlanStatus.textContent = error.message; button.disabled = false; }
}

async function loadProjects(selectedId = projectSelect.value) {
  try {
    const data = await apiJson("/api/projects");
    projects = data.projects;
    refreshYouTubeMetadataSelectors();
    const importDestination = projectImportDestination.value; projectImportDestination.replaceChildren(new Option("Choose a destination project", ""), ...projects.map((project) => new Option(`${project.name} (${project.tracks.length} tracks)`, project.id))); if (projects.some((project) => project.id === importDestination)) projectImportDestination.value = importDestination;
    projectSelect.replaceChildren(new Option("Choose a project", ""));
    for (const project of projects) projectSelect.append(new Option(project.name, project.id));
    const nextId = projects.some((project) => project.id === selectedId) ? selectedId : "";
    projectSelect.value = nextId;
    renderSelectedProject(nextId);
    await loadLatestBatch(nextId);
  } catch (error) {
    projectStatus.textContent = error.message;
  }
}

function renderSelectedProject(id) {
  const project = projects.find((candidate) => candidate.id === id);
  projectWorkspace.hidden = !project;
  if (!project) {
    selectedBatchProjectId = ""; selectedBatchTrackIds = [];
    trackOverviewGroups.replaceChildren(); syncBatchSelectionUi(); return;
  }
  if (selectedBatchProjectId !== project.id) selectedBatchTrackIds = [];
  selectedBatchProjectId = project.id;
  selectedBatchTrackIds = reconcileBatchSelection(project, selectedBatchTrackIds);
  projectName.value = project.name;
  projectTheme.value = project.theme;
  projectThematicOpening.value = project.thematicOpening ?? "";
  projectCreated.textContent = `Created ${new Date(project.createdAt).toLocaleString()}`;
  renderProjectPlanningMetadata(project);
  projectProgress.textContent = formatProjectProgress(project.progress);
  plannedTrackList.replaceChildren();
  project.tracks.forEach((track, index) => plannedTrackList.append(createPlannedTrackCard(project, track, index)));
  if (!project.tracks.length) {
    const empty = document.createElement("p");
    empty.textContent = "No planned tracks yet.";
    plannedTrackList.append(empty);
  }
  renderTrackOverview(project);
  syncBatchSelectionUi();
}

function renderTrackOverview(project) {
  trackOverviewGroups.replaceChildren(...buildProjectTrackOverview(project).map((group) => {
    const section = document.createElement("section"); section.className = "track-overview-group"; section.setAttribute("aria-labelledby", `overview-${group.key}`);
    const heading = document.createElement("h4"); heading.id = `overview-${group.key}`; heading.textContent = `${group.label} (${group.count})`;
    section.append(heading);
    if (!group.count) {
      const empty = document.createElement("p"); empty.className = "track-overview-empty"; empty.textContent = "No tracks"; section.append(empty);
    } else {
      const list = document.createElement("ul");
      for (const track of group.tracks) {
        const item = document.createElement("li"); item.className = "track-overview-track";
        if (group.key === "notGenerated" && isBatchEligibleTrack(track)) {
          const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.className = "track-overview-selector batch-selection-checkbox";
          checkbox.dataset.batchTrackId = track.id; checkbox.checked = selectedBatchTrackIds.includes(track.id);
          checkbox.setAttribute("aria-label", `Select ${track.title} for batch generation`);
          checkbox.addEventListener("change", () => handleBatchSelectionChange(track.id, checkbox.checked));
          item.append(checkbox);
        }
        const link = document.createElement("button"); link.type = "button"; link.className = "track-overview-link"; link.textContent = track.title;
        link.setAttribute("aria-label", `Focus track editor for ${track.title}`);
        link.addEventListener("click", () => focusPlannedTrack(track.id));
        item.append(link); list.append(item);
      }
      section.append(list);
    }
    return section;
  }));
}

function createPlannedTrackCard(project, track, index) {
  const card = document.createElement("article");
  card.className = "planned-card";
  card.dataset.plannedTrackId = track.id;
  card.tabIndex = -1;
  const heading = document.createElement("div");
  heading.className = "library-heading-row";
  const number = document.createElement("strong");
  number.textContent = `${index + 1}. ${track.title}`;
  const badge = document.createElement("span");
  badge.className = "status-badge";
  badge.textContent = track.status;
  heading.append(number, badge);

  const title = field("Title", track.title, "input", 120);
  const direction = field("Musical direction", track.direction, "textarea", 1000);
  const promptField = field("Complete Lyria generation prompt", track.prompt, "textarea", 2000);
  const planning = document.createElement("p"); planning.className = "track-meta"; planning.textContent = describeTrackPlanning(track);
  const thematic = field("YouTube thematic opening override", track.thematicOpening ?? "", "input", 180);
  thematic.control.placeholder = project.thematicOpening || "Music for the last job.";
  title.control.dataset.plannedField = "title";
  direction.control.dataset.plannedField = "direction";
  promptField.control.dataset.plannedField = "prompt";
  const locked = track.status === "Generated";
  for (const control of [title.control, direction.control, promptField.control]) control.disabled = locked;

  if (!locked) {
    const selector = document.createElement("label");
    selector.className = "batch-selector";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "batch-track-selector batch-selection-checkbox";
    checkbox.value = track.id;
    checkbox.dataset.batchTrackId = track.id;
    checkbox.checked = selectedBatchTrackIds.includes(track.id);
    checkbox.setAttribute("aria-label", `Include ${track.title} in batch`);
    checkbox.addEventListener("change", () => handleBatchSelectionChange(track.id, checkbox.checked));
    selector.append(checkbox, document.createTextNode("Select for batch"));
    card.append(selector);
  }

  const actions = document.createElement("div");
  actions.className = "track-actions";
  const cardMessage = configurePlannedTrackMessage(document.createElement("p"));
  cardMessage.id = `planned-track-message-${track.id}`;
  const saveThematic = actionButton("Save thematic opening", "secondary compact", async () => {
    try { await apiJson(`/api/projects/${project.id}/tracks/${track.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ thematicOpening: thematic.control.value }) }); await loadProjects(project.id); projectStatus.textContent = "Track thematic opening saved."; }
    catch (error) { showPlannedTrackMessage(cardMessage, error.message); }
  });
  actions.append(saveThematic);
  if (!locked) {
    const save = actionButton("Save plan", "secondary compact", async () => {
      try {
        await apiJson(`/api/projects/${project.id}/tracks/${track.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.control.value, direction: direction.control.value, prompt: promptField.control.value }),
        });
        await loadProjects(project.id);
        projectStatus.textContent = "Planned track saved.";
      } catch (error) { projectStatus.textContent = error.message; }
    });
    const generate = actionButton("Generate this track", "compact", async () => {
      const draft = plannedTrackDraft(title.control.value, direction.control.value, promptField.control.value);
      if (hasUnsavedPlannedTrackChanges(track, draft)) {
        showPlannedTrackMessage(cardMessage, "Unsaved changes detected. Save this planned track before generating. No paid request was made.");
        return;
      }
      if (!window.confirm(buildPaidGenerationConfirmation(track))) {
        showPlannedTrackMessage(cardMessage, "Generation cancelled. No paid request was made.");
        return;
      }
      generate.disabled = true;
      showPlannedTrackMessage(cardMessage, "Generating one planned track… Keep this page open.");
      try {
        const data = await apiJson(`/api/projects/${project.id}/tracks/${track.id}/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expected: generationSnapshot(track) }),
        });
        player.src = data.audioUrl;
        download.href = data.audioUrl;
        download.download = data.filename;
        result.hidden = false;
        await Promise.all([loadProjects(project.id), loadLibrary()]);
        const refreshedMessage = document.getElementById(`planned-track-message-${track.id}`);
        if (refreshedMessage) {
          showPlannedTrackMessage(refreshedMessage, data.warning || "Track generated, linked, and saved in the Track Library.");
        }
      } catch (error) { showPlannedTrackMessage(cardMessage, error.message); }
      finally { generate.disabled = false; }
    });
    actions.append(save, generate);
  }
  const remove = actionButton("Remove from project", "danger compact", async () => {
    const audioNote = locked ? " The generated MP3 will remain in the Track Library." : "";
    if (!window.confirm(`Remove “${track.title}” from this project?${audioNote}`)) return;
    try {
      await apiJson(`/api/projects/${project.id}/tracks/${track.id}`, { method: "DELETE" });
      await loadProjects(project.id);
      projectStatus.textContent = `Planned track removed.${audioNote}`;
    } catch (error) { projectStatus.textContent = error.message; }
  });
  actions.append(remove);
  if (locked) {
    const recordingPanel = createProjectRecording(project, track, cardMessage);
    card.append(heading, planning, title.wrapper, direction.wrapper, promptField.wrapper, thematic.wrapper, recordingPanel, actions, cardMessage);
  } else {
    card.append(heading, planning, title.wrapper, direction.wrapper, promptField.wrapper, thematic.wrapper, actions, cardMessage);
  }
  return card;
}

function createProjectRecording(project, track, cardMessage) {
  const panel = document.createElement("section");
  panel.className = "project-recording";
  const recording = track.recording;
  if (!recording) {
    const warning = document.createElement("p");
    warning.textContent = "The linked recording is unavailable. Refresh or restart before taking further action.";
    panel.append(warning);
    return panel;
  }

  const heading = document.createElement("strong");
  heading.textContent = `Current recording: ${recording.title}`;
  const filename = document.createElement("p");
  filename.className = "track-meta";
  filename.textContent = recording.filename;
  const audio = document.createElement("audio");
  audio.controls = true;
  audio.preload = "metadata";
  audio.volume = 0.5;
  audio.src = `/audio/${encodeURIComponent(recording.filename)}`;

  const statusLabel = document.createElement("label");
  statusLabel.textContent = "Review status";
  const review = document.createElement("select");
  for (const value of ["Unreviewed", "Keep", "Reject"]) {
    const option = new Option(value, value, false, value === recording.reviewStatus);
    review.append(option);
  }
  review.addEventListener("change", async () => {
    review.disabled = true;
    try {
      await apiJson(`/api/tracks/${encodeURIComponent(recording.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewStatus: review.value }),
      });
      await Promise.all([loadProjects(project.id), loadLibrary()]);
      projectStatus.textContent = "Review status saved in the project and Track Library.";
    } catch (error) {
      showPlannedTrackMessage(cardMessage, error.message);
      review.disabled = false;
    }
  });
  statusLabel.append(review);
  panel.append(heading, filename, audio, statusLabel);

  if (recording.reviewStatus === "Reject") {
    const editor = document.createElement("div");
    editor.className = "regeneration-editor";
    const notice = document.createElement("p");
    notice.className = "warning";
    notice.textContent = `Regeneration will replace the rejected recording ${recording.filename} only after the new recording is safely saved.`;
    const promptLabel = document.createElement("label");
    promptLabel.textContent = "Revised regeneration prompt";
    const revisedPrompt = document.createElement("textarea");
    revisedPrompt.minLength = 10;
    revisedPrompt.maxLength = 2000;
    revisedPrompt.value = recording.prompt;
    promptLabel.append(revisedPrompt);
    const regenerate = actionButton("Regenerate rejected recording", "compact", async () => {
      if (!hasSubstantivePromptRevision(recording.prompt, revisedPrompt.value)) {
        showPlannedTrackMessage(cardMessage, "Revise the prompt before regenerating. Whitespace-only changes do not qualify. No paid request was made.");
        return;
      }
      if (!window.confirm(buildRegenerationConfirmation(recording, revisedPrompt.value))) {
        showPlannedTrackMessage(cardMessage, "Regeneration cancelled. No paid request was made.");
        return;
      }
      regenerate.disabled = true;
      revisedPrompt.disabled = true;
      showPlannedTrackMessage(cardMessage, "Generating one replacement… The rejected recording remains safe until commit completes.");
      try {
        const data = await apiJson(`/api/projects/${encodeURIComponent(project.id)}/tracks/${encodeURIComponent(track.id)}/regenerate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: revisedPrompt.value,
            expected: { libraryTrackId: recording.id, prompt: recording.prompt },
          }),
        });
        player.src = data.audioUrl;
        download.href = data.audioUrl;
        download.download = data.filename;
        result.hidden = false;
        await Promise.all([loadProjects(project.id), loadLibrary()]);
        const message = document.getElementById(`planned-track-message-${track.id}`);
        if (message) showPlannedTrackMessage(message, data.warning || "Rejected recording replaced safely. The new recording is awaiting review.");
      } catch (error) {
        showPlannedTrackMessage(cardMessage, error.message);
        regenerate.disabled = false;
        revisedPrompt.disabled = false;
      }
    });
    editor.append(notice, promptLabel, regenerate);
    panel.append(editor);
  }
  return panel;
}

async function startBatch() {
  const project = projects.find((candidate) => candidate.id === projectSelect.value);
  if (!project) return;
  const selectedIds = reconcileBatchSelection(project, selectedBatchTrackIds);
  if (selectedIds.length < 1 || selectedIds.length > 5) {
    batchStatus.textContent = "Select between 1 and 5 pending tracks.";
    return;
  }
  for (const trackId of selectedIds) {
    const track = project.tracks.find((candidate) => candidate.id === trackId);
    const card = plannedTrackList.querySelector(`[data-planned-track-id="${CSS.escape(trackId)}"]`);
    const controls = card?.querySelectorAll("[data-planned-field]");
    if (!track || !controls?.length) continue;
    const values = Object.fromEntries([...controls].map((control) => [control.dataset.plannedField, control.value]));
    if (hasUnsavedPlannedTrackChanges(track, plannedTrackDraft(values.title, values.direction, values.prompt))) {
      const message = card.querySelector(".planned-track-message");
      showPlannedTrackMessage(message, "Unsaved changes detected. Save this planned track before batch generation. No paid request was made.");
      batchStatus.textContent = "Save all selected track changes before approving a paid batch.";
      return;
    }
  }
  const expected = buildBatchSnapshot(project, selectedIds);
  if (!window.confirm(buildBatchConfirmation(project.name, expected.tracks))) {
    batchStatus.textContent = "Batch cancelled. No API request was made.";
    return;
  }
  setBatchActionsBlocked(true);
  batchStatus.textContent = "Authorising the saved batch snapshot…";
  try {
    const data = await apiJson(`/api/projects/${encodeURIComponent(project.id)}/batches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expected }),
    });
    activeBatchId = data.batch.id;
    renderBatch(data.batch);
    scheduleBatchPoll();
  } catch (error) {
    batchStatus.textContent = error.message;
    setBatchActionsBlocked(false);
  }
}

async function stopBatch() {
  if (!activeBatchId) return;
  stopBatchButton.disabled = true;
  try {
    const data = await apiJson(`/api/batches/${encodeURIComponent(activeBatchId)}/stop`, { method: "POST" });
    renderBatch(data.batch);
    scheduleBatchPoll();
  } catch (error) {
    batchStatus.textContent = error.message;
  } finally {
    stopBatchButton.disabled = false;
  }
}

async function loadLatestBatch(projectId) {
  clearTimeout(batchPollTimer);
  activeBatchId = undefined;
  batchCompleted.replaceChildren();
  batchStatus.textContent = "";
  stopBatchButton.hidden = true;
  setBatchActionsBlocked(Boolean(projectId));
  if (!projectId) return;
  try {
    const data = await apiJson("/api/batches");
    if (data.safety?.blocked) {
      renderBatchSafety(data.safety);
      return;
    }
    const active = data.batches.find((candidate) => ["approved", "running", "stopping"].includes(candidate.status));
    if (active) {
      renderBatch(active);
      if (active.projectId !== projectId) batchStatus.textContent = `A batch is active in another project. ${describeBatch(active)}`;
      scheduleBatchPoll();
      return;
    }
    const batch = data.batches.find((candidate) => candidate.projectId === projectId);
    if (!batch) { setBatchActionsBlocked(false); return; }
    renderBatch(batch);
  } catch (error) {
    setBatchActionsBlocked(true);
    batchStatus.textContent = error.message;
  }
}

function scheduleBatchPoll() {
  clearTimeout(batchPollTimer);
  batchPollTimer = setTimeout(refreshBatch, 1000);
}

async function refreshBatch() {
  if (!activeBatchId) return;
  try {
    const data = await apiJson(`/api/batches/${encodeURIComponent(activeBatchId)}`);
    renderBatch(data.batch);
    if (data.safety?.blocked) {
      renderBatchSafety(data.safety);
      return;
    }
    await Promise.all([loadProjects(projectSelect.value), loadLibrary()]);
    if (["approved", "running", "stopping"].includes(data.batch.status)) scheduleBatchPoll();
  } catch (error) {
    batchStatus.textContent = `Batch status could not be refreshed: ${error.message} The server will not automatically retry or resume generation.`;
  }
}

function renderBatch(batch) {
  const active = ["approved", "running", "stopping"].includes(batch.status);
  activeBatchId = active ? batch.id : undefined;
  batchStatus.textContent = describeBatch(batch);
  batchCompleted.replaceChildren(...batch.completed.map((track) => {
    const item = document.createElement("li");
    item.textContent = `${track.title} — ${track.filename}`;
    return item;
  }));
  setBatchActionsBlocked(active);
  stopBatchButton.hidden = !active;
  stopBatchButton.disabled = batch.status === "stopping";
}

function renderBatchSafety(safety) {
  activeBatchId = undefined;
  clearTimeout(batchPollTimer);
  setBatchActionsBlocked(true);
  stopBatchButton.hidden = true;
  batchStatus.textContent = safety.message;
}

function handleBatchSelectionChange(trackId, checked) {
  const project = projects.find((candidate) => candidate.id === projectSelect.value);
  const update = updateBatchSelection(project, selectedBatchTrackIds, trackId, checked);
  selectedBatchTrackIds = update.selectedIds;
  if (update.limitExceeded) batchStatus.textContent = "A batch can authorise at most five paid requests.";
  syncBatchSelectionUi();
}

function syncBatchSelectionUi() {
  const selected = new Set(selectedBatchTrackIds);
  const state = batchSelectionUiState(selected.size, batchActionsBlocked);
  for (const checkbox of document.querySelectorAll(".batch-selection-checkbox")) {
    checkbox.checked = selected.has(checkbox.dataset.batchTrackId);
    checkbox.disabled = state.checkboxesDisabled;
  }
  overviewBatchCount.textContent = `${selected.size} / 5 selected`;
  generateBatchButton.disabled = state.generateDisabled;
  overviewGenerateBatchButton.disabled = state.generateDisabled;
  overviewClearBatchButton.disabled = state.clearDisabled;
}

function setBatchActionsBlocked(blocked) {
  batchActionsBlocked = blocked;
  syncBatchSelectionUi();
}

function field(labelText, value, kind, maxLength) {
  const wrapper = document.createElement("label");
  wrapper.textContent = labelText;
  const control = document.createElement(kind);
  control.value = value;
  control.maxLength = maxLength;
  wrapper.append(control);
  return { wrapper, control };
}

function actionButton(text, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", handler);
  return button;
}

async function loadMixes(selectedId = currentMixId) {
  try {
    const data = await apiJson("/api/mixes");
    mixes = data.mixes;
    refreshYouTubeMetadataSelectors();
    const recoverySelection = compilationRecoveryMix.value; compilationRecoveryMix.replaceChildren(new Option("Choose a mix", ""), ...mixes.map((mix) => new Option(mix.title, mix.id))); if (mixes.some((mix) => mix.id === recoverySelection)) compilationRecoveryMix.value = recoverySelection;
    mixSelect.replaceChildren(new Option("New mix", ""));
    for (const mix of mixes) mixSelect.append(new Option(mix.title, mix.id));
    if (selectedId && mixes.some((mix) => mix.id === selectedId)) {
      mixSelect.value = selectedId;
      selectMixDraft(selectedId);
    }
    if (!data.status.available) mixStatus.textContent = data.status.error;
  } catch (error) { mixStatus.textContent = error.message; }
}

function selectMixDraft(id) {
  const mix = mixes.find((candidate) => candidate.id === id);
  currentMixId = mix?.id ?? "";
  mixTitle.value = mix?.title ?? "Untitled Mix";
  mixCrossfade.value = mix?.crossfadeSeconds ?? 8;
  mixTrackIds = mix ? [...mix.trackIds] : [];
  invalidateMixPlan(true); renderMixTrackOptions();
}

function renderMixTrackOptions() {
  renderMixRecordingOptions();
  renderMixDraftTracks();
}

async function loadMixRecordingDetails() {
  try {
    const data = await apiJson("/api/mix-recordings");
    mixRecordingDetails = data.recordings;
    renderMixRecordingOptions();
  } catch (error) {
    mixRecordingDetails = libraryTracks.map((track) => ({ ...track, error: error.message }));
    renderMixRecordingOptions();
  }
}

function renderMixRecordingOptions() {
  const query = mixRecordingFilter.value.trim().toLocaleLowerCase();
  const details = new Map(mixRecordingDetails.map((recording) => [recording.id, recording]));
  const visible = libraryTracks.filter((track) => !query || `${track.title} ${track.filename}`.toLocaleLowerCase().includes(query));
  if (!visible.length) {
    const empty = document.createElement("p"); empty.className = "track-meta";
    empty.textContent = libraryTracks.length ? "No recordings match this filter." : "No Track Library recordings are available.";
    mixRecordingList.replaceChildren(empty); return;
  }
  mixRecordingList.replaceChildren(...visible.map((track) => {
    const option = document.createElement("article"); option.className = "mix-recording-option";
    const text = document.createElement("div"); const title = document.createElement("strong"); title.textContent = track.title;
    const metadata = document.createElement("p"); const detail = details.get(track.id);
    metadata.textContent = detail?.duration ? `${formatMixDuration(detail.duration)} · ${track.filename}` : detail?.error ? `Duration unavailable · ${detail.error}` : `Loading duration… · ${track.filename}`;
    text.append(title, metadata);
    const included = mixTrackIds.includes(track.id);
    const add = actionButton(included ? "Included" : "Add", included ? "secondary compact" : "compact", () => addSingleRecordingToMix(track.id));
    add.disabled = included;
    option.append(text, add); return option;
  }));
}

function addSingleRecordingToMix(trackId) {
  const result = addRecordingToMix(mixTrackIds, trackId);
  mixTrackIds = result.trackIds;
  if (result.added) mixStatus.textContent = "Recording added to the end of the current mix.";
  invalidateMixPlan(true); renderMixTrackOptions();
}

function addAllAcceptedToMix() {
  const project = projects.find((candidate) => candidate.id === projectSelect.value);
  if (!project) { mixStatus.textContent = "Select a Music Project before using Add All Accepted."; return; }
  const result = addAcceptedProjectRecordings(mixTrackIds, project);
  mixTrackIds = result.trackIds;
  mixStatus.textContent = result.acceptedCount
    ? `Added ${result.addedCount} accepted recording${result.addedCount === 1 ? "" : "s"}; skipped ${result.skippedCount} already included.`
    : "The selected project has no generated recordings marked Keep.";
  invalidateMixPlan(true); renderMixTrackOptions();
}

function renderMixDraftTracks() {
  const viewModels = buildMixTrackViewModels(mixTrackIds, libraryTracks);
  mixTrackList.replaceChildren(...viewModels.map(({ id, track, missing }, index) => {
    const item = document.createElement("li"); item.className = "mix-track-item";
    if (missing) item.classList.add("missing");
    const title = document.createElement("strong"); title.textContent = `${index + 1}. ${missing ? "Missing recording — unavailable" : track.title}`;
    const actions = document.createElement("div"); actions.className = "track-actions";
    const up = actionButton("Move up", "secondary compact", () => moveMixTrack(index, -1));
    const down = actionButton("Move down", "secondary compact", () => moveMixTrack(index, 1));
    const remove = actionButton("Remove", "danger compact", () => { mixTrackIds = removeMixTrackId(mixTrackIds, index); invalidateMixPlan(true); renderMixTrackOptions(); });
    up.disabled = index === 0; down.disabled = index === mixTrackIds.length - 1;
    actions.append(up, down, remove); item.append(title);
    if (missing) {
      const warning = document.createElement("p"); warning.textContent = `Recording ID ${id} is missing. Restore it to the Track Library or explicitly remove it before planning.`; item.append(warning);
    } else {
      const audio = document.createElement("audio"); audio.controls = true; audio.preload = "metadata"; audio.src = `/audio/${encodeURIComponent(track.filename)}`; item.append(audio);
    }
    item.append(actions); return item;
  }));
}

function moveMixTrack(index, offset) {
  const destination = index + offset;
  if (destination < 0 || destination >= mixTrackIds.length) return;
  [mixTrackIds[index], mixTrackIds[destination]] = [mixTrackIds[destination], mixTrackIds[index]];
  invalidateMixPlan(true); renderMixDraftTracks();
}

function invalidateMixPlan(refreshPreview = false) {
  approvedMixPlan = undefined; mixPlanDetails.replaceChildren();
  if (refreshPreview) scheduleMixDurationPreview();
}

function scheduleMixDurationPreview() {
  clearTimeout(mixPreviewTimer);
  const requestId = ++mixPreviewRequest;
  mixDurationPreview.textContent = "Loading actual recording durations with FFprobe…";
  mixPreviewTimer = setTimeout(() => refreshMixDurationPreview(requestId), 200);
}

async function refreshMixDurationPreview(requestId = ++mixPreviewRequest) {
  try {
    const data = await apiJson("/api/mixes/preview", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackIds: mixTrackIds, crossfadeSeconds: Number(mixCrossfade.value) }),
    });
    if (requestId !== mixPreviewRequest) return undefined;
    mixDurationPreview.textContent = describeMixDuration(data.preview);
    return data.preview;
  } catch (error) {
    if (requestId === mixPreviewRequest) mixDurationPreview.textContent = `Duration preview unavailable: ${error.message}`;
    return undefined;
  }
}

async function saveMixDraft() {
  const body = JSON.stringify({ title: mixTitle.value, trackIds: mixTrackIds, crossfadeSeconds: Number(mixCrossfade.value) });
  const data = await apiJson(currentMixId ? `/api/mixes/${encodeURIComponent(currentMixId)}` : "/api/mixes", {
    method: currentMixId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body,
  });
  currentMixId = data.mix.id;
  await loadMixes(currentMixId);
  return data.mix;
}

async function reviewMixPlan() {
  try {
    await saveMixDraft();
    mixStatus.textContent = "Probing source durations and calculating the mix…";
    const previewData = await apiJson("/api/mixes/preview", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackIds: mixTrackIds, crossfadeSeconds: Number(mixCrossfade.value) }),
    });
    const preview = previewData.preview;
    mixDurationPreview.textContent = describeMixDuration(preview);
    if (!preview.meetsMinimum) {
      const heading = document.createElement("h3"); heading.textContent = "Mix duration review";
      const list = document.createElement("ol");
      for (const track of preview.tracks) { const item = document.createElement("li"); item.textContent = `${track.title} — ${formatMixDuration(track.duration)}`; list.append(item); }
      const summary = document.createElement("p"); summary.textContent = describeMixDuration(preview);
      const blocked = actionButton("Render unavailable — mix is too short", "secondary compact", () => {}); blocked.disabled = true;
      mixPlanDetails.replaceChildren(heading, list, summary, blocked);
      mixStatus.textContent = "This mix can be inspected but cannot be rendered until its estimated duration is strictly greater than 60:00. Aim for about 62 minutes of source material to leave room for crossfades.";
      return;
    }
    const data = await apiJson(`/api/mixes/${encodeURIComponent(currentMixId)}/plan`, { method: "POST" });
    approvedMixPlan = data.plan;
    const heading = document.createElement("h3"); heading.textContent = "Approved mix plan";
    const list = document.createElement("ol");
    for (const track of data.plan.tracks) { const item = document.createElement("li"); item.textContent = `${track.title} — ${formatMixDuration(track.duration)}`; list.append(item); }
    const summary = document.createElement("p");
    const transitionDurations = data.plan.transitions.map((transition) => `${transition.duration}s`).join(", ");
    summary.textContent = `Crossfades by join: ${transitionDurations} · Source total: ${formatMixDuration(data.plan.totalSourceDuration)} · Crossfade overlap: ${formatMixDuration(data.plan.totalCrossfadeOverlap)} · Expected final: ${formatMixDuration(data.plan.expectedDuration)} · Output: ${data.plan.outputFilename}`;
    const render = actionButton("Render WAV master", "compact", renderApprovedMix);
    mixPlanDetails.replaceChildren(heading, list, summary, render);
    mixStatus.textContent = "Review the complete plan, then explicitly confirm the local render.";
  } catch (error) { mixStatus.textContent = error.message; }
}

async function renderApprovedMix(event) {
  const plan = approvedMixPlan;
  if (!plan || !window.confirm(buildMixConfirmation(plan))) { mixStatus.textContent = "Mix render cancelled. FFmpeg was not started."; return; }
  const controls = [...document.querySelectorAll(".mix-section button, .mix-section input, .mix-section select")];
  controls.forEach((control) => { control.disabled = true; });
  mixStatus.textContent = "Rendering the local 24-bit WAV master…";
  try {
    const data = await apiJson(`/api/mixes/${encodeURIComponent(plan.mixId)}/render`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ outputFilename: plan.outputFilename, snapshot: plan.snapshot }),
    });
    await loadMixes(plan.mixId);
    const link = document.createElement("a"); link.className = "download"; link.href = data.export.downloadUrl; link.download = data.export.filename; link.textContent = `Download ${data.export.filename}`;
    mixPlanDetails.replaceChildren(link); mixStatus.textContent = "WAV master validated, saved, and ready to download.";
  } catch (error) { mixStatus.textContent = error.message; }
  finally { controls.forEach((control) => { control.disabled = false; }); }
}

async function importCompilationAsset(files) {
  if (compilationAssetFile.disabled) return;
  const [file] = files;
  compilationAssetFile.value = "";
  if (files.length !== 1 || !/\.mp4$/i.test(file.name)) {
    compilationAssetImportStatus.textContent = "Choose one MP4 visual asset.";
    return;
  }
  compilationAssetFile.disabled = true;
  compilationRefresh.disabled = true;
  compilationAssetImportStatus.textContent = "Importing and validating the MP4 locally…";
  try {
    const { asset } = await apiJson("/api/compilation-videos/assets", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream", "X-Visual-Asset-Filename": encodeURIComponent(file.name) },
      body: file,
    });
    await loadCompilationSources(asset.filename);
    compilationAssetImportStatus.textContent = compilationAsset.value === asset.filename
      ? `Imported and selected ${asset.filename}.`
      : `Imported ${asset.filename}. Use Refresh local assets if it does not appear.`;
  } catch (error) {
    compilationAssetImportStatus.textContent = error.message;
  } finally {
    compilationAssetFile.disabled = false;
    compilationRefresh.disabled = false;
  }
}

async function loadCompilationSources(preferredAsset) {
  compilationStatus.textContent = "Loading completed WAV masters and visual assets…";
  invalidateCompilationPlan();
  try {
    const data = await apiJson("/api/compilation-videos/sources");
    const selectedMaster = compilationMaster.value; const selectedAsset = preferredAsset ?? compilationAsset.value;
    compilationMaster.replaceChildren(new Option("Choose a WAV master", ""), ...data.masters.map((item) => new Option(item.filename, item.filename)));
    compilationAsset.replaceChildren(new Option("Choose a visual asset", ""), ...data.assets.map((item) => new Option(item.filename, item.filename)));
    if (data.masters.some((item) => item.filename === selectedMaster)) compilationMaster.value = selectedMaster;
    if (data.assets.some((item) => item.filename === selectedAsset)) compilationAsset.value = selectedAsset;
    if (!data.status.available) throw new Error(data.status.error || "FFmpeg/FFprobe is unavailable.");
    compilationStatus.textContent = `${data.masters.length} WAV master(s) and ${data.assets.length} visual asset(s) available.`;
  } catch (error) { compilationStatus.textContent = error.message; }
}

function invalidateCompilationPlan() {
  approvedCompilationPlan = undefined;
  compilationPlanDetails.replaceChildren();
}

async function reviewCompilationPlan() {
  invalidateCompilationPlan();
  compilationPlanButton.disabled = true;
  compilationStatus.textContent = "Inspecting the selected WAV and visual with FFprobe…";
  const inputs = { masterFilename: compilationMaster.value, assetFilename: compilationAsset.value, title: compilationTitle.value };
  try {
    const data = await apiJson("/api/compilation-videos/plan", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inputs),
    });
    if (inputs.masterFilename !== compilationMaster.value || inputs.assetFilename !== compilationAsset.value ||
        inputs.title !== compilationTitle.value) {
      compilationStatus.textContent = "The selected inputs changed. Review the assembly plan again.";
      return;
    }
    approvedCompilationPlan = data.plan;
    const plan = data.plan;
    const summary = document.createElement("p");
    summary.textContent = `WAV: ${plan.master.filename} (${formatCompilationDuration(plan.master.duration)}) · Visual: ${plan.asset.filename} (${formatCompilationDuration(plan.asset.duration)} per loop) · Expected: ${formatCompilationDuration(plan.expectedDuration)} · Provenance: ${plan.provenance.status} — ${plan.provenance.message} · H.264/AAC, 1920 × 1080, yuv420p, 48 kHz stereo · Destination: ${plan.outputFilename}`;
    const render = document.createElement("button"); render.type = "button"; render.textContent = "Render full-length MP4";
    render.addEventListener("click", renderCompilationVideo);
    compilationPlanDetails.replaceChildren(summary, render);
    compilationStatus.textContent = plan.provenance.verified ? "Verified chapter provenance. Review the complete plan, then explicitly confirm the local FFmpeg render." : "Provenance is incomplete or ambiguous. You may cancel, or explicitly continue knowing automatic YouTube chapters may be unavailable.";
  } catch (error) { compilationStatus.textContent = error.message; }
  finally { compilationPlanButton.disabled = false; }
}

async function renderCompilationVideo(event) {
  const plan = approvedCompilationPlan;
  if (!plan || !window.confirm(buildCompilationVideoConfirmation(plan))) {
    compilationStatus.textContent = "Compilation render cancelled. FFmpeg was not started.";
    return;
  }
  const renderButton = event.currentTarget;
  renderButton.disabled = true;
  compilationStatus.textContent = "Rendering the full-length MP4 locally. The source WAV and visual remain unchanged…";
  try {
    const data = await apiJson("/api/compilation-videos/render", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ masterFilename: plan.master.filename, assetFilename: plan.asset.filename, outputFilename: plan.outputFilename, snapshot: plan.snapshot }),
    });
    const link = document.createElement("a"); link.className = "download"; link.href = data.video.downloadUrl; link.download = data.video.filename; link.textContent = `Download ${data.video.filename}`;
    compilationPlanDetails.append(link);
    approvedCompilationPlan = undefined;
    compilationStatus.textContent = "Compilation video validated and published locally.";
    if (data.video.thumbnailWarning) compilationStatus.textContent += ` ${data.video.thumbnailWarning}`;
    if (data.video.thumbnail) compilationPlanDetails.append(makeThumbnailPreview(data.video.thumbnail));
    await syncRenderedCompilation(data.video.filename);
    if (data.video.thumbnail || data.video.thumbnailWarning) {
      const manage = document.createElement("button");
      manage.type = "button";
      manage.className = "secondary";
      manage.textContent = "Manage thumbnail";
      manage.addEventListener("click", () => {
        youtubeUploadSource.value = data.video.filename;
        youtubeUploadSource.dispatchEvent(new Event("input"));
        thumbnailTools.scrollIntoView({ block: "nearest" });
      });
      compilationPlanDetails.append(manage);
    }
  } catch (error) { compilationStatus.textContent = error.message; renderButton.disabled = false; }
}

async function reviewMasterRecovery() {
  approvedMasterRecovery = undefined; approvedVideoRecovery = undefined; compilationRecoveryDetails.replaceChildren(); compilationStatus.textContent = "Measuring the WAV and source recordings without modifying them…";
  try { const data = await apiJson("/api/compilation-videos/recovery/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ masterFilename: compilationMaster.value, mixId: compilationRecoveryMix.value }) }); approvedMasterRecovery = data.plan; const details = document.createElement("pre"); details.className = "chapter-preview"; details.textContent = `${data.plan.message}\n\n${data.plan.timeline.map((item) => `${formatCompilationDuration(item.startSeconds)} ${item.title}`).join("\n")}`; const approve = document.createElement("button"); approve.type = "button"; approve.textContent = "Approve recovered WAV timeline"; approve.addEventListener("click", approveMasterRecovery); compilationRecoveryDetails.append(details, approve); compilationStatus.textContent = "Review the proposed evidence-backed timeline. Nothing is saved until approval."; }
  catch (error) { compilationStatus.textContent = error.message; }
}
async function approveMasterRecovery() { if (!approvedMasterRecovery || !window.confirm("Persist this recovered WAV-to-mix timeline? The WAV will not be modified.")) return; try { await apiJson("/api/compilation-videos/recovery/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(approvedMasterRecovery) }); approvedMasterRecovery = undefined; compilationStatus.textContent = "Recovered WAV provenance saved with an audit history. Existing media was unchanged."; await loadCompilationSources(); } catch (error) { compilationStatus.textContent = error.message; } }
async function reviewVideoRecovery() { approvedVideoRecovery = undefined; compilationRecoveryDetails.replaceChildren(); try { const data = await apiJson("/api/compilation-videos/recovery/video/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: youtubeMetadataSource.value, masterFilename: compilationMaster.value, mixId: compilationRecoveryMix.value }) }); approvedVideoRecovery = data.plan; const summary = document.createElement("p"); summary.textContent = `${data.plan.message} MP4 fingerprint: ${data.plan.fingerprint}.`; const approve = document.createElement("button"); approve.type = "button"; approve.textContent = "Approve existing MP4 association"; approve.addEventListener("click", approveVideoRecovery); compilationRecoveryDetails.append(summary, approve); compilationStatus.textContent = "Review the retained fingerprint and verified WAV association. The MP4 will not be modified."; } catch (error) { compilationStatus.textContent = error.message; } }
async function approveVideoRecovery() { if (!approvedVideoRecovery || !window.confirm("Associate this unchanged MP4 with the verified recovered WAV timeline?")) return; try { await apiJson("/api/compilation-videos/recovery/video/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(approvedVideoRecovery) }); approvedVideoRecovery = undefined; compilationStatus.textContent = "Existing MP4 provenance recovered. Regenerate metadata to use verified chapters."; } catch (error) { compilationStatus.textContent = error.message; } }

async function loadYouTubeConnection() {
  youtubeStatus.textContent = "Checking YouTube connection…";
  try {
    const data = await apiJson("/api/youtube/status");
    renderYouTubeConnection(data.connection);
    return data.connection;
  } catch (error) {
    youtubeChannel.hidden = true; youtubeDisconnect.hidden = true; youtubeConnect.disabled = false;
    youtubeStatus.textContent = error.message;
  }
}

function renderYouTubeConnection(connection) {
  youtubeConnect.disabled = !connection.configured;
  youtubeConnect.textContent = connection.channel ? "Reconnect or change channel" : "Connect to YouTube";
  youtubeDisconnect.hidden = !connection.channel;
  youtubeChannel.hidden = !connection.channel;
  youtubeStatus.textContent = `${connection.message} Default future visibility: ${connection.defaultVisibility}. Uploads are not enabled.`;
  youtubeChannel.replaceChildren();
  if (!connection.channel) return;
  if (connection.channel.thumbnailUrl) {
    const image = document.createElement("img"); image.src = connection.channel.thumbnailUrl; image.alt = `${connection.channel.name} channel thumbnail`; image.referrerPolicy = "no-referrer"; youtubeChannel.append(image);
  } else { const placeholder = document.createElement("div"); placeholder.className = "status-badge"; placeholder.textContent = "YouTube"; youtubeChannel.append(placeholder); }
  const details = document.createElement("div");
  const name = document.createElement("strong"); name.textContent = connection.channel.name;
  const id = document.createElement("p"); id.textContent = `Channel ID: ${connection.channel.id}`;
  details.append(name, id);
  if (connection.channel.handle) { const handle = document.createElement("p"); handle.textContent = `Handle: ${connection.channel.handle}`; details.append(handle); }
  const binding = document.createElement("p"); binding.className = "track-meta"; binding.textContent = connection.reconnectRequired ? "Reconnect and verify this channel before future uploads." : "This verified channel is bound for future uploads."; details.append(binding);
  youtubeChannel.append(details);
}

async function connectYouTube() {
  youtubeConnect.disabled = true;
  youtubeStatus.textContent = "Opening Google's account and YouTube channel authorization…";
  try {
    const data = await apiJson("/api/youtube/connect", { method: "POST" });
    const popup = window.open(data.authorizationUrl, "youtube-oauth", "popup,width=640,height=760");
    if (!popup) throw new Error("The authorization window was blocked. Allow pop-ups for this local application and try again.");
    popup.focus();
    clearInterval(youtubeAuthPoll);
    youtubeAuthPoll = setInterval(async () => {
      if (popup.closed) { clearInterval(youtubeAuthPoll); youtubeAuthPoll = undefined; await loadYouTubeConnection(); return; }
      const connection = await loadYouTubeConnection();
      if (connection?.connected) { clearInterval(youtubeAuthPoll); youtubeAuthPoll = undefined; popup.close(); }
    }, 2000);
    youtubeStatus.textContent = "Complete authorization in the Google window. Choose the intended YouTube channel, then return here.";
  } catch (error) { youtubeStatus.textContent = error.message; youtubeConnect.disabled = false; }
}

async function disconnectYouTube() {
  if (!window.confirm("Disconnect the verified YouTube channel? This removes the local authorization and revokes it with Google where possible. No videos will be changed.")) return;
  youtubeDisconnect.disabled = true;
  youtubeStatus.textContent = "Disconnecting YouTube authorization…";
  try { const data = await apiJson("/api/youtube/disconnect", { method: "POST" }); renderYouTubeConnection(data.connection); }
  catch (error) { youtubeStatus.textContent = error.message; youtubeDisconnect.disabled = false; }
}

async function loadYouTubeUploads() {
  const requestId = ++uploadSourceRequestId;
  try {
    const data = await apiJson("/api/youtube/uploads");
    if (requestId < appliedUploadSourceRequestId) return true;
    appliedUploadSourceRequestId = requestId;
    const selected = youtubeUploadSource.value;
    youtubeUploadSource.replaceChildren(new Option("Choose a completed compilation", ""), ...data.sources.map((source) => new Option(`${source.filename} — ${formatUploadBytes(source.size)}`, source.filename)));
    const metadataSelected = youtubeMetadataSource.value;
    youtubeMetadataSource.replaceChildren(new Option("Choose a compilation", ""), ...data.sources.map((source) => new Option(source.filename, source.filename)));
    if (data.sources.some((source) => source.filename === metadataSelected)) youtubeMetadataSource.value = metadataSelected;
    describeCreativeSource();
    if (youtubeMetadataKind.value === "compilation" && metadataSelected !== youtubeMetadataSource.value) invalidateYouTubeMetadata();
    if (data.sources.some((source) => source.filename === selected)) youtubeUploadSource.value = selected;
    if (selected !== youtubeUploadSource.value) {
      approvedYouTubeUploadPlan = undefined;
      youtubeUploadPlanDetails.replaceChildren();
      loadSelectedThumbnail();
    }
    renderYouTubeUploadRecords(data.records);
    youtubeUploadStatus.textContent = data.status.blocked ? data.status.message : data.status.active ? "A private YouTube upload is active. Progress updates automatically." : `${data.sources.length} completed compilation(s) available. No upload starts without plan review and confirmation.`;
    clearInterval(youtubeUploadPoll);
    if (data.status.active) youtubeUploadPoll = setInterval(loadYouTubeUploads, 1500);
    return true;
  } catch (error) { youtubeUploadStatus.textContent = error.message; return false; }
}

function makeThumbnailPreview(thumbnail) {
  const container = document.createElement("div");
  const image = document.createElement("img");
  image.className = "thumbnail-preview";
  image.src = thumbnail.previewUrl;
  image.alt = `Thumbnail for ${thumbnail.videoFilename}`;
  const caption = document.createElement("p");
  caption.className = "track-meta";
  const source = { automatic: "Automatic extraction", frame: "Selected video frame", custom: "Custom image" }[thumbnail.method];
  const time = thumbnail.timestamp === undefined ? "" : ` · ${thumbnail.timestamp.toFixed(2)} s`;
  caption.textContent = `${thumbnail.videoFilename} · ${source}${time} · ${thumbnail.width} × ${thumbnail.height} · ${formatUploadBytes(thumbnail.size)} · Validated JPEG`;
  container.append(image, caption);
  return container;
}

function loadSelectedThumbnail() {
  thumbnailRevision++;
  thumbnailTools.hidden = !youtubeUploadSource.value;
  thumbnailCurrent.replaceChildren();
  delete thumbnailCurrent.dataset.id;
  thumbnailCandidate.replaceChildren();
  thumbnailTime.value = "";
  thumbnailStatus.textContent = "";
  thumbnailAutomatic.textContent = "Generate automatic thumbnail";
  if (!thumbnailTools.hidden) return runThumbnailAction("ensure");
}

function importThumbnailImage(files) {
  if (thumbnailFile.disabled) return;
  const [file] = files;
  thumbnailFile.value = "";
  if (files.length !== 1 || !file.size || file.size >= 2_000_000) {
    thumbnailStatus.textContent = "Choose one JPEG or PNG smaller than 2 MB.";
    return;
  }
  return runThumbnailAction("custom", { file });
}

async function runThumbnailAction(action, { timestamp, id, file } = {}) {
  const filename = youtubeUploadSource.value;
  if (!filename) return;
  const revision = ++thumbnailRevision;
  const controls = [thumbnailAutomatic, thumbnailPreview, thumbnailFile];
  for (const control of controls) control.disabled = true;
  thumbnailStatus.textContent = action === "ensure" ? "Checking for a thumbnail or extracting a default…" : "Processing thumbnail locally…";
  try {
    const request = file ? {
      url: `/api/thumbnails/custom?filename=${encodeURIComponent(filename)}`,
      headers: { "Content-Type": "application/octet-stream" }, body: file,
    } : {
      url: "/api/thumbnails", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename, action, timestamp, id }),
    };
    const { thumbnail, videoDuration } = await apiJson(request.url, { method: "POST", headers: request.headers, body: request.body });
    if (revision !== thumbnailRevision) return;
    thumbnailTime.max = videoDuration;
    if (action === "preview") {
      const use = document.createElement("button");
      use.type = "button";
      use.className = "secondary";
      use.textContent = "Use this frame";
      use.addEventListener("click", () => runThumbnailAction("activate", { id: thumbnail.id }));
      thumbnailCandidate.replaceChildren(makeThumbnailPreview(thumbnail), use);
      thumbnailStatus.textContent = "Frame preview ready.";
    } else {
      const changed = thumbnailCurrent.dataset.id !== thumbnail.id;
      thumbnailCurrent.dataset.id = thumbnail.id;
      thumbnailCurrent.replaceChildren(makeThumbnailPreview(thumbnail));
      thumbnailCandidate.replaceChildren();
      thumbnailAutomatic.textContent = "Restore automatic thumbnail";
      if (changed && approvedYouTubeUploadPlan?.thumbnail?.id !== thumbnail.id) {
        approvedYouTubeUploadPlan = undefined;
        youtubeUploadPlanDetails.replaceChildren();
      }
      thumbnailStatus.textContent = "Thumbnail ready.";
    }
  } catch (error) {
    if (revision === thumbnailRevision) {
      thumbnailStatus.textContent = error.message;
      if (action === "ensure") thumbnailAutomatic.textContent = "Retry thumbnail generation";
    }
  } finally {
    if (revision === thumbnailRevision) for (const control of controls) control.disabled = false;
  }
}

async function refreshYouTubeMetadataAssets() {
  youtubeMetadataRefresh.disabled = true;
  youtubeMetadataAssetsStatus.textContent = "Refreshing local assets…";
  try {
    const [projectData, mixData, sourcesLoaded] = await Promise.all([
      apiJson("/api/projects"), apiJson("/api/mixes"), loadYouTubeUploads(),
    ]);
    projects = projectData.projects;
    mixes = mixData.mixes;
    refreshYouTubeMetadataSelectors();
    if (!sourcesLoaded) throw new Error("Could not refresh completed compilations. Try again.");
    youtubeMetadataAssetsStatus.textContent = "Local projects, mixes and compilations refreshed.";
  } catch (error) { youtubeMetadataAssetsStatus.textContent = error.message; }
  finally { youtubeMetadataRefresh.disabled = false; }
}

function metadataDraftValues() {
  return [youtubeMetadataTitle.value, youtubeMetadataDescription.value, youtubeMetadataTags.value];
}

async function syncRenderedCompilation(filename) {
  if (!await loadYouTubeUploads()) {
    youtubeMetadataAssetsStatus.textContent = `${filename} was saved. Use Refresh local assets to load it.`;
    return;
  }
  if (generatedYouTubeMetadata || youtubeMetadataGenerate.disabled || metadataDraftValues().some((value) => value !== "") ||
      youtubeMetadataKind.value === "individual") {
    pendingCompilationFilename = filename;
    youtubeMetadataSwitch.textContent = `Switch to ${filename}`;
    youtubeMetadataSwitch.hidden = false;
    youtubeMetadataAssetsStatus.textContent = `${filename} is available. Your current metadata is still in place.`;
    return;
  }
  await selectRenderedCompilation(filename);
}

async function selectRenderedCompilation(filename) {
  if (![...youtubeMetadataSource.options].some((option) => option.value === filename)) {
    youtubeMetadataAssetsStatus.textContent = "The compilation is no longer listed. Refresh local assets and try again.";
    return;
  }
  youtubeMetadataKind.value = "compilation";
  youtubeMetadataSource.value = filename;
  refreshYouTubeMetadataSelectors();
  pendingCompilationFilename = undefined;
  youtubeMetadataSwitch.hidden = true;
  invalidateYouTubeMetadata();
  youtubeMetadataAssetsStatus.textContent = `Selected ${filename} for metadata.`;
  await resolveYouTubeCompilationSelection();
}

async function resolveYouTubeCompilationSelection() {
  const filename = youtubeMetadataSource.value;
  if (youtubeMetadataKind.value !== "compilation" || !filename) return;
  const revision = metadataSelectionRevision;
  youtubeMetadataAssociation.textContent = "Checking saved compilation provenance…";
  try {
    const result = await apiJson(`/api/youtube/metadata/compilation-selection?filename=${encodeURIComponent(filename)}`);
    if (revision !== metadataSelectionRevision) return;
    if (result.projectId && result.mixId) {
      if (!projects.some((project) => project.id === result.projectId) || !mixes.some((mix) => mix.id === result.mixId)) {
        youtubeMetadataAssociation.textContent = "Verified sources are missing from the current selectors. Refresh local assets and reselect the compilation.";
        return;
      }
      youtubeMetadataProject.value = result.projectId;
      youtubeMetadataMix.value = result.mixId;
      refreshYouTubeMetadataSelectors();
      invalidateYouTubeMetadata();
    }
    youtubeMetadataAssociation.textContent = result.message;
  } catch (error) {
    if (revision === metadataSelectionRevision) youtubeMetadataAssociation.textContent = `Automatic selection unavailable. ${error.message}`;
  }
}

async function loadYouTubeMetadata() {
  try { const data = await apiJson("/api/youtube/metadata"); renderYouTubeStyle(data); refreshYouTubeMetadataSelectors(); }
  catch (error) { youtubeStyleStatus.textContent = error.message; }
}

function renderYouTubeStyle(data) {
  const profile = data.profile;
  renderYouTubeAnalysisProposal(data.analysisProposal);
  if (!profile) { youtubeStyleStatus.textContent = data.bundledAnalysis?.message || "No channel style profile saved. Import the authorized Beyond the Blackwall channel or enter a profile manually."; return; }
  for (const [key, field] of Object.entries(youtubeStyleFields)) field.value = Array.isArray(profile[key]) ? profile[key].join(key === "links" ? "\n" : ", ") : profile[key] ?? "";
  currentYoutubeGenreProfiles = profile.genreProfiles ?? [];
  youtubeStyleStatus.textContent = `${data.importedVideos.length} channel video(s) informed the profile. ${profile.findings?.join(" ") ?? ""} ${data.bundledAnalysis?.message ?? ""}`.trim();
  youtubeStyleSources.textContent = data.importedVideos.length ? `Source videos: ${data.importedVideos.map((video) => video.title).join(" · ")}` : "No existing videos informed this profile.";
}

function renderYouTubeAnalysisProposal(proposal) {
  proposedYouTubeStyle = proposal; youtubeAnalysisProposal.hidden = !proposal; youtubeAnalysisReport.replaceChildren(); youtubeAnalysisProfilePreview.textContent = proposal ? JSON.stringify(proposal.proposedProfile, null, 2) : "";
  if (!proposal) return;
  const summary = document.createElement("p"); summary.textContent = proposal.report.summary;
  const heading = document.createElement("strong"); heading.textContent = "Observed conventions";
  const observations = document.createElement("ul"); for (const item of proposal.report.observedConventions) { const li = document.createElement("li"); li.textContent = `${item.category}: ${item.pattern} — sources: ${item.sourceVideoIds.join(", ")}`; observations.append(li); }
  const recommendationsHeading = document.createElement("strong"); recommendationsHeading.textContent = "Recommendations (not observed facts)";
  const recommendations = document.createElement("ul"); for (const item of proposal.report.recommendations) { const li = document.createElement("li"); li.textContent = `${item.recommendation} — ${item.rationale}${item.sourceVideoIds.length ? ` — sources: ${item.sourceVideoIds.join(", ")}` : ""}`; recommendations.append(li); }
  const inconsistencies = document.createElement("p"); inconsistencies.textContent = `Inconsistencies: ${proposal.report.inconsistencies.map((item) => item.issue).join(" · ") || "None reported"}`;
  youtubeAnalysisReport.append(summary, heading, observations, recommendationsHeading, recommendations, inconsistencies);
}

function refreshYouTubeMetadataSelectors() {
  const previousInputs = youtubeMetadataInputKey();
  const selectedProject = youtubeMetadataProject.value; const selectedMix = youtubeMetadataMix.value;
  youtubeMetadataProject.replaceChildren(new Option("Choose a project", ""), ...projects.map((project) => new Option(project.name, project.id)));
  youtubeMetadataMix.replaceChildren(new Option("Choose a mix", ""), ...mixes.map((mix) => new Option(mix.title, mix.id)));
  if (projects.some((project) => project.id === selectedProject)) youtubeMetadataProject.value = selectedProject;
  if (mixes.some((mix) => mix.id === selectedMix)) youtubeMetadataMix.value = selectedMix;
  const project = projects.find((item) => item.id === youtubeMetadataProject.value); const selectedTrack = youtubeMetadataTrack.value; const tracks = (project?.tracks ?? []).filter((track) => track.libraryTrackId);
  youtubeMetadataTrack.replaceChildren(new Option("Choose a generated track", ""), ...tracks.map((track) => new Option(track.title, track.id))); if (tracks.some((track) => track.id === selectedTrack)) youtubeMetadataTrack.value = selectedTrack;
  const individual = youtubeMetadataKind.value === "individual";
  for (const field of [youtubeMetadataTrack, youtubeMetadataMix, youtubeMetadataSource]) {
    field.disabled = field === youtubeMetadataTrack ? !individual : individual;
    field.parentElement.hidden = field.disabled;
  }
  if (previousInputs !== youtubeMetadataInputKey()) invalidateYouTubeMetadata();
  describeCreativeSource();
}

async function importYouTubeStyle() {
  youtubeStyleImport.disabled = true; youtubeStyleRefresh.disabled = true; youtubeStyleStatus.textContent = "Reading existing uploads without modifying them…";
  try { renderYouTubeStyle(await apiJson("/api/youtube/metadata/import", { method: "POST" })); }
  catch (error) { youtubeStyleStatus.textContent = error.message; }
  finally { youtubeStyleImport.disabled = false; youtubeStyleRefresh.disabled = false; }
}

async function saveYouTubeStyle() {
  const body = {}; for (const [key, field] of Object.entries(youtubeStyleFields)) body[key] = field.value;
  body.genreProfiles = currentYoutubeGenreProfiles;
  youtubeStyleSave.disabled = true;
  try { await apiJson("/api/youtube/metadata/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); await loadYouTubeMetadata(); youtubeStyleStatus.textContent = "Style profile saved locally."; }
  catch (error) { youtubeStyleStatus.textContent = error.message; }
  finally { youtubeStyleSave.disabled = false; }
}

async function exportYouTubeAnalysisMetadata() {
  youtubeAnalysisExport.disabled = true;
  try {
    const data = await apiJson("/api/youtube/metadata/analysis-export");
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "beyond-the-blackwall.json"; link.click(); URL.revokeObjectURL(url);
    youtubeStyleStatus.textContent = "Reviewable channel metadata exported locally. No credentials or unrelated application data were included; sharing it through GitHub is a separate manual action.";
  } catch (error) { youtubeStyleStatus.textContent = error.message; }
  finally { youtubeAnalysisExport.disabled = false; }
}

async function importYouTubeStyleAnalysis() {
  const file = youtubeAnalysisFile.files?.[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const data = await apiJson("/api/youtube/metadata/analysis-import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed) });
    renderYouTubeAnalysisProposal(data.proposal); youtubeStyleStatus.textContent = "Reviewed analysis imported. Preview the report and profile; existing profile fields are unchanged.";
  } catch (error) { youtubeStyleStatus.textContent = error instanceof SyntaxError ? "The selected analysis file is not valid JSON." : error.message; }
  finally { youtubeAnalysisFile.value = ""; }
}

async function acceptYouTubeStyleProposal() {
  if (!proposedYouTubeStyle || !window.confirm("Accept this reviewed channel-style proposal and replace the corresponding profile fields? Unrelated manual fields will be preserved.")) return;
  youtubeAnalysisAccept.disabled = true;
  try { await apiJson("/api/youtube/metadata/analysis-accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proposalId: proposedYouTubeStyle.id }) }); await loadYouTubeMetadata(); youtubeStyleStatus.textContent = "Imported profile accepted. Review or edit the saved fields at any time."; }
  catch (error) { youtubeStyleStatus.textContent = error.message; }
  finally { youtubeAnalysisAccept.disabled = false; }
}

function youtubeMetadataInputs() {
  const projectId = youtubeMetadataProject.value;
  return youtubeMetadataKind.value === "individual"
    ? { projectId, trackId: youtubeMetadataTrack.value }
    : { projectId, mixId: youtubeMetadataMix.value, sourceFilename: youtubeMetadataSource.value };
}

function youtubeMetadataInputKey() { return JSON.stringify(youtubeMetadataInputs()); }

function invalidateYouTubeMetadata() {
  metadataSelectionRevision++;
  generatedYouTubeMetadata = undefined;
  youtubeMetadataApprove.disabled = true;
  youtubeMetadataUse.disabled = true;
  youtubeLinkRepair.hidden = true;
  youtubeMetadataAssociation.textContent = "";
  youtubeChapterPreview.textContent = "";
  youtubeMetadataAnalysis.textContent = "";
  youtubeMetadataMode.textContent = "";
  youtubeCreativeStatus.textContent = "";
  youtubeMetadataStatus.textContent = "Selection changed. Generate metadata again before approval.";
}

function creativeSelection() {
  return { kind: youtubeMetadataKind.value, ...youtubeMetadataInputs() };
}

function describeCreativeSource() {
  const label = (field) => field.selectedOptions?.[0]?.textContent ?? field.value;
  const source = youtubeMetadataKind.value === "individual" ? youtubeMetadataTrack : youtubeMetadataSource;
  youtubeCreativeSource.textContent = youtubeMetadataProject.value && source.value
    ? `Current brief source: ${label(youtubeMetadataProject)} · ${label(source)}`
    : "Select a project and recording or compilation to prepare a brief.";
}

async function exportCreativeBrief() {
  youtubeCreativeExport.disabled = true;
  const revision = metadataSelectionRevision;
  youtubeCreativeStatus.textContent = "Preparing the creative brief locally…";
  try {
    const { filename, brief } = await apiJson("/api/youtube/metadata/creative-brief", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(creativeSelection()),
    });
    if (revision !== metadataSelectionRevision) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(brief, null, 2) + "\n"], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    youtubeCreativeStatus.textContent = "Brief downloaded. Review its creative context before sharing it.";
  } catch (error) { if (revision === metadataSelectionRevision) youtubeCreativeStatus.textContent = error.message; }
  finally { youtubeCreativeExport.disabled = false; }
}

async function importCreativeMetadata(files) {
  if (youtubeCreativeFile.disabled) return;
  const [file] = files;
  youtubeCreativeFile.value = "";
  if (files.length !== 1 || !/\.json$/i.test(file.name)) {
    youtubeCreativeStatus.textContent = "Choose a single creative metadata JSON file.";
    return;
  }
  if (file.size > 64 * 1024) {
    youtubeCreativeStatus.textContent = "Choose a creative response no larger than 64 KiB.";
    return;
  }
  const revision = metadataSelectionRevision;
  const query = new URLSearchParams(creativeSelection());
  youtubeCreativeFile.disabled = true;
  youtubeCreativeStatus.textContent = "Checking the creative response against the saved source…";
  try {
    const { metadata } = await apiJson(`/api/youtube/metadata/creative-import?${query}`, {
      method: "POST", headers: { "Content-Type": "text/plain; charset=utf-8" }, body: file,
    });
    if (revision !== metadataSelectionRevision) return;
    if ((generatedYouTubeMetadata || metadataDraftValues().some(Boolean)) &&
        !window.confirm("This response matches the selected source. Replace the current metadata draft?")) {
      youtubeCreativeStatus.textContent = "Response matches the source. Your current draft was kept.";
      return;
    }
    invalidateYouTubeMetadata();
    showYouTubeMetadataPreview(metadata);
    youtubeCreativeStatus.textContent = "Creative response matches the current saved source. Review the assembled metadata before approving.";
  } catch (error) { if (revision === metadataSelectionRevision) youtubeCreativeStatus.textContent = error.message; }
  finally { youtubeCreativeFile.disabled = false; }
}

async function generateYouTubeMetadata() {
  const individual = youtubeMetadataKind.value === "individual";
  invalidateYouTubeMetadata();
  const revision = metadataSelectionRevision;
  const startingDraft = JSON.stringify(metadataDraftValues());
  youtubeMetadataGenerate.disabled = true;
  youtubeMetadataStatus.textContent = individual ? "Building track metadata from the saved project and recording…" : "Building chapters from the actual mix timeline…";
  try {
    const endpoint = individual ? "/api/youtube/metadata/generate-track" : "/api/youtube/metadata/generate"; const body = youtubeMetadataInputs();
    const data = await apiJson(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (revision !== metadataSelectionRevision) return;
    if (startingDraft !== JSON.stringify(metadataDraftValues())) {
      youtubeMetadataStatus.textContent = "Your edits were preserved. Generate again when ready to replace them.";
      return;
    }
    showYouTubeMetadataPreview(data.metadata);
  } catch (error) { if (revision === metadataSelectionRevision) youtubeMetadataStatus.textContent = error.message; }
  finally { youtubeMetadataGenerate.disabled = false; }
}

function showYouTubeMetadataPreview(metadata) {
  const individual = metadata.kind === "individual";
  generatedYouTubeMetadata = metadata;
  youtubeMetadataMode.textContent = metadata.mode === "creative" ? "Preview from imported creative metadata" : "Preview generated from saved profile";
  youtubeMetadataTitle.value = metadata.title;
  youtubeMetadataDescription.value = metadata.description;
  youtubeMetadataTags.value = metadata.tags.join(", ");
  youtubeChapterPreview.textContent = metadata.chapters || (individual ? "No chapters for individual-track metadata." : "No verified chapters are available; no timestamps were guessed.");
  youtubeMetadataAnalysis.classList.toggle("warning", metadata.warnings.length > 0);
  youtubeMetadataAnalysis.textContent = `Provenance: ${metadata.provenanceStatus ?? "not applicable"}. Project/mix linkage: ${metadata.linkageDiagnostics?.status ?? "not applicable"}. ${describeGenreAnalysis(metadata.genreAnalysis)} Tags: ${metadata.tags.join(", ") || "none"}. Hashtags: ${metadata.hashtags.join(" ") || "none"}. ${metadata.warnings.join(" ")}`;
  youtubeLinkRepair.hidden = individual || !metadata.linkageDiagnostics?.missingRecordings?.some((item) => item.repairable);
  youtubeMetadataApprove.disabled = false;
  youtubeMetadataUse.disabled = individual || metadata.mode === "creative";
  youtubeMetadataStatus.textContent = metadata.chapters || individual ? "Review and edit every field before approval." : "Review the provenance and project-link warnings before approval.";
}

function describeGenreAnalysis(analysis) {
  if (!analysis) return "Primary genres: none. Secondary influences: none.";
  const describe = (items) => items.map((item) => `${item.genre} (${item.evidence.map((entry) => `${entry.source}: “${entry.term}”`).join("; ") || "no cited term"})`).join(", ") || "none";
  const omitted = analysis.omittedFields?.length ? ` Omitted: ${analysis.omittedFields.join("; ")}.` : "";
  return `Primary genres: ${describe(analysis.primaryGenres)}. Secondary influences: ${describe(analysis.secondaryInfluences)}.${omitted}`;
}

async function reviewProjectMixLinkRepair() {
  if (!generatedYouTubeMetadata || generatedYouTubeMetadata.kind !== "compilation") return; youtubeLinkRepair.disabled = true;
  try {
    const request = { projectId: generatedYouTubeMetadata.projectId, mixId: generatedYouTubeMetadata.mixId, sourceFilename: generatedYouTubeMetadata.source.filename };
    const { plan } = await apiJson("/api/youtube/metadata/link-repair/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) });
    const summary = plan.repairs.map((item) => `${item.title ?? item.libraryTrackId} (${item.libraryTrackId})`).join("\n");
    if (!window.confirm(`Repair these missing project links?\n\n${summary}\n\n${plan.message}\n\nNo recordings or media files will be modified.`)) return;
    await apiJson("/api/youtube/metadata/link-repair/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...request, snapshot: plan.snapshot }) });
    invalidateYouTubeMetadata(); youtubeMetadataStatus.textContent = "Legacy project links repaired from stored project and planned-track evidence. Generate metadata again to verify chapters."; await loadProjects();
  } catch (error) { youtubeMetadataStatus.textContent = error.message; }
  finally { youtubeLinkRepair.disabled = false; }
}

async function approveYouTubeMetadata() {
  const metadata = generatedYouTubeMetadata;
  if (!metadata) return;
  const draft = metadataDraftValues();
  const [title, description, tags] = draft;
  try {
    const result = await apiJson("/api/youtube/metadata/approve", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: metadata.kind, mode: metadata.mode, projectId: metadata.projectId, trackId: metadata.trackId,
        mixId: metadata.mixId, sourceFilename: metadata.source.filename, inputSnapshot: metadata.inputSnapshot, title, description, tags,
      }),
    });
    if (generatedYouTubeMetadata !== metadata) return;
    const editedWhileSaving = JSON.stringify(draft) !== JSON.stringify(metadataDraftValues());
    if (metadata.mode === "creative" && metadata.kind === "compilation") {
      metadata.approvalId = editedWhileSaving ? undefined : result.approval.id;
      youtubeMetadataUse.disabled = editedWhileSaving;
    }
    youtubeMetadataStatus.textContent = editedWhileSaving ? "The earlier draft was approved. Review and approve your latest edits." :
      "Approved metadata saved for this exact project, source, profile and provenance state.";
  } catch (error) { if (generatedYouTubeMetadata === metadata) youtubeMetadataStatus.textContent = error.message; }
}

async function useYouTubeMetadata() {
  const metadata = generatedYouTubeMetadata;
  if (!metadata || youtubeMetadataUse.disabled) return;
  if (metadata.mode === "creative") {
    const draft = JSON.stringify(metadataDraftValues());
    try { await apiJson(`/api/youtube/metadata/creative-approval/${encodeURIComponent(metadata.approvalId)}`); }
    catch (error) {
      if (generatedYouTubeMetadata === metadata) {
        youtubeMetadataUse.disabled = true;
        youtubeMetadataStatus.textContent = error.message;
      }
      return;
    }
    if (generatedYouTubeMetadata !== metadata || draft !== JSON.stringify(metadataDraftValues()) || youtubeMetadataUse.disabled) return;
  }
  youtubeUploadSource.value = metadata.source.filename;
  loadSelectedThumbnail();
  youtubeUploadTitle.value = youtubeMetadataTitle.value;
  youtubeUploadDescription.value = youtubeMetadataDescription.value;
  youtubeUploadTags.value = youtubeMetadataTags.value;
  approvedYouTubeUploadPlan = undefined;
  youtubeUploadPlanDetails.replaceChildren();
  youtubeMetadataStatus.textContent = "Copied to the Private Upload form. Upload still requires its normal review and explicit confirmation.";
}

function renderYouTubeUploadRecords(records) {
  youtubeUploadRecords.replaceChildren();
  if (!records.length) { const empty = document.createElement("p"); empty.className = "track-meta"; empty.textContent = "No YouTube upload records yet."; youtubeUploadRecords.append(empty); return; }
  for (const record of records) {
    const card = document.createElement("article"); card.className = "youtube-upload-record";
    const heading = document.createElement("strong"); heading.textContent = record.title;
    const statusLine = document.createElement("p"); statusLine.textContent = `${record.status} · PRIVATE · ${record.sourceFilename}`;
    const channel = document.createElement("p"); channel.textContent = `Destination channel: ${record.channelName ?? "Verified channel"} (${record.channelId})`;
    const progress = document.createElement("progress"); progress.max = 100; progress.value = record.progressPercent; progress.setAttribute("aria-label", `${record.title} upload progress`);
    const bytes = document.createElement("p"); bytes.textContent = `${formatUploadBytes(record.uploadedBytes)} of ${formatUploadBytes(record.sourceSize)} (${record.progressPercent.toFixed(1)}%)`;
    const message = document.createElement("p"); message.className = "track-meta"; message.textContent = record.message ?? "";
    const disclosure = document.createElement("p"); disclosure.className = record.disclosureStatus === "Verified" ? "track-meta" : "warning"; disclosure.textContent = `YouTube altered/synthetic disclosure: ${record.disclosureStatus ?? "not yet submitted"}.${record.readyForPublicRelease ? " Verified in the API response." : " Do not treat this video as ready for public release until the declaration is verified in YouTube Studio."}`;
    card.append(heading, statusLine, channel, disclosure, progress, bytes, message);
    const thumbnailLine = document.createElement("p");
    thumbnailLine.className = record.thumbnailStatus === "Failed" ? "warning" : "track-meta";
    const thumbnailState = { Pending: "pending", Applying: "applying", Succeeded: "applied", Failed: "failed", NeedsReview: "manual review required" }[record.thumbnailStatus] ?? "not attempted";
    thumbnailLine.textContent = `Thumbnail: ${thumbnailState}.${record.thumbnailMessage ? ` ${record.thumbnailMessage}` : ""}`;
    card.append(thumbnailLine);
    if (record.youtubeVideoId) {
      const id = document.createElement("p"); id.textContent = `YouTube video ID: ${record.youtubeVideoId}`;
      const link = document.createElement("a"); link.className = "text-link"; link.href = record.youtubeVideoUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Open private video on YouTube";
      const studio = document.createElement("a"); studio.className = "text-link"; studio.href = record.youtubeStudioUrl || `https://studio.youtube.com/video/${encodeURIComponent(record.youtubeVideoId)}/edit`; studio.target = "_blank"; studio.rel = "noopener noreferrer"; studio.textContent = "Verify AI disclosure in YouTube Studio";
      card.append(id, link, document.createTextNode(" · "), studio);
      if (record.status === "Completed" && !["Succeeded", "Applying", "Pending", "NeedsReview"].includes(record.thumbnailStatus)) {
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "secondary compact";
        retry.textContent = "Retry thumbnail upload";
        retry.addEventListener("click", async () => {
          const selected = record.thumbnail ? "the thumbnail saved with this upload" : "the current local thumbnail for this video";
          if (!window.confirm(`Apply ${selected} to private video ${record.youtubeVideoId}? Only the thumbnail will be sent.`)) return;
          retry.disabled = true;
          youtubeUploadStatus.textContent = "Applying the thumbnail to the saved private video…";
          try { await apiJson(`/api/youtube/uploads/${encodeURIComponent(record.id)}/thumbnail`, { method: "POST" }); await loadYouTubeUploads(); }
          catch (error) { youtubeUploadStatus.textContent = error.message; retry.disabled = false; }
        });
        card.append(retry);
      }
      if (!record.readyForPublicRelease) {
        const confirmDisclosure = document.createElement("button"); confirmDisclosure.type = "button"; confirmDisclosure.className = "secondary compact"; confirmDisclosure.textContent = "Confirm Studio disclosure review";
        confirmDisclosure.addEventListener("click", async () => { if (!window.confirm("Confirm that you reviewed this exact private video in YouTube Studio and its altered/synthetic-content disclosure is set correctly?")) return; try { await apiJson(`/api/youtube/uploads/${encodeURIComponent(record.id)}/disclosure-confirmation`, { method: "POST" }); await loadYouTubeUploads(); } catch (error) { youtubeUploadStatus.textContent = error.message; } });
        card.append(confirmDisclosure);
      }
    }
    if (record.canResume) {
      const resume = document.createElement("button"); resume.type = "button"; resume.className = "secondary compact"; resume.textContent = "Resume saved session";
      resume.addEventListener("click", () => resumeYouTubeUpload(record)); card.append(resume);
    }
    youtubeUploadRecords.append(card);
  }
}

async function reviewYouTubeUploadPlan() {
  if (thumbnailFile.disabled && youtubeUploadSource.value) {
    youtubeUploadStatus.textContent = "Wait for the local thumbnail check before reviewing the upload.";
    return;
  }
  approvedYouTubeUploadPlan = undefined; youtubeUploadPlanDetails.replaceChildren(); youtubeUploadPlanButton.disabled = true;
  youtubeUploadStatus.textContent = "Inspecting the source and verifying the connected channel…";
  try {
    const input = () => JSON.stringify({ filename: youtubeUploadSource.value, title: youtubeUploadTitle.value, description: youtubeUploadDescription.value, tags: youtubeUploadTags.value });
    const body = input();
    const revision = thumbnailRevision;
    const data = await apiJson("/api/youtube/uploads/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body });
    if (revision !== thumbnailRevision || body !== input()) {
      youtubeUploadStatus.textContent = "The upload fields or thumbnail changed. Review the plan again.";
      return;
    }
    approvedYouTubeUploadPlan = data.plan; const plan = data.plan;
    const summary = document.createElement("p"); summary.textContent = `PRIVATE upload · ${plan.source.filename} · ${formatUploadBytes(plan.source.size)} · ${formatUploadDuration(plan.source.duration)} · Destination: ${plan.channel.name}${plan.channel.handle ? ` (${plan.channel.handle})` : ""} · Channel ID: ${plan.channel.id} · Altered/synthetic content: YES (${plan.disclosureReason})`;
    const start = document.createElement("button"); start.type = "button"; start.textContent = "Upload privately to YouTube"; start.addEventListener("click", startYouTubeUpload);
    youtubeUploadPlanDetails.replaceChildren(summary, start); youtubeUploadStatus.textContent = "Review the exact destination and PRIVATE visibility, then explicitly confirm the upload.";
    if (plan.thumbnail) youtubeUploadPlanDetails.insertBefore(makeThumbnailPreview(plan.thumbnail), start);
    else {
      const note = document.createElement("p");
      note.textContent = "No local thumbnail is selected for this upload.";
      youtubeUploadPlanDetails.insertBefore(note, start);
    }
  } catch (error) { youtubeUploadStatus.textContent = error.message; }
  finally { youtubeUploadPlanButton.disabled = false; }
}

async function startYouTubeUpload(event) {
  const plan = approvedYouTubeUploadPlan;
  if (thumbnailFile.disabled) {
    youtubeUploadStatus.textContent = "Wait for the local thumbnail operation, then review the upload plan.";
    return;
  }
  if (!plan || !window.confirm(buildYouTubeUploadConfirmation(plan))) { youtubeUploadStatus.textContent = "Upload cancelled. No YouTube session was created."; return; }
  const button = event.currentTarget;
  button.disabled = true; youtubeUploadStatus.textContent = "Starting the explicitly approved PRIVATE resumable upload…";
  try {
    await apiJson("/api/youtube/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: plan.source.filename, title: plan.title, description: plan.description, tags: plan.tags, snapshot: plan.snapshot }) });
    approvedYouTubeUploadPlan = undefined; youtubeUploadPlanDetails.replaceChildren(); await loadYouTubeUploads();
  } catch (error) { youtubeUploadStatus.textContent = error.message; button.disabled = false; }
}

async function resumeYouTubeUpload(record) {
  if (!window.confirm(`Resume the existing PRIVATE upload session for “${record.title}”? No new YouTube video or upload session will be created.`)) return;
  youtubeUploadStatus.textContent = "Checking and resuming the saved YouTube session…";
  try { await apiJson(`/api/youtube/uploads/${encodeURIComponent(record.id)}/resume`, { method: "POST" }); await loadYouTubeUploads(); }
  catch (error) { youtubeUploadStatus.textContent = error.message; }
}

async function apiJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
