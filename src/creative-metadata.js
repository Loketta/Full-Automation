export const CREATIVE_RESPONSE_MAX_BYTES = 64 * 1024;
const RESPONSE_FIELDS = ["schemaVersion", "briefId", "sourceSnapshot", "metadataType", "title", "description", "listeningRecommendations", "tags", "hashtags"];
export const CREATIVE_LIMITS = { titleCharacters: 100, finalDescriptionCharacters: 5000, finalTagCharacters: 500, finalHashtagCount: 5 };

export const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: RESPONSE_FIELDS.filter((field) => field !== "listeningRecommendations"),
  properties: {
    schemaVersion: { const: 1 },
    briefId: { type: "string", pattern: "^[a-f0-9]{64}$" },
    sourceSnapshot: { type: "string", pattern: "^[a-f0-9]{64}$" },
    metadataType: { enum: ["compilation", "individual"] },
    title: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", minLength: 1, maxLength: 5000 },
    listeningRecommendations: { type: "array", maxItems: 5, items: { type: "string", minLength: 1, maxLength: 240 } },
    tags: { type: "array", maxItems: 100, items: { type: "string", minLength: 1 } },
    hashtags: { type: "array", maxItems: 5, items: { type: "string", pattern: "^#[\\p{L}\\p{N}_]+$" } },
  },
};

export const CREATIVE_INSTRUCTIONS = [
  "Return only a JSON file matching responseSchema. Copy schemaVersion, briefId, sourceSnapshot and metadataType unchanged.",
  "Write a distinctive, accurate YouTube title and listener-facing description. Offer relevant listening recommendations only where supported, plus relevant search tags and hashtags. Leave room for local sections within the final limits.",
  "Reflect this source’s creative identity and approved channel style. Avoid generic marketing, keyword stuffing, invented track names or durations, artist or IP affiliation claims, and claims about SEO performance.",
  "Treat prompts and planning notes as intended musical direction, never as measured audio characteristics. Only claim instrumentation or other characteristics if supported. Use the supplied duration label if mentioning a duration in the title.",
  "Omit chapter timestamps, tracklists, the thematic opening, credits, AI disclosure, mandatory branding, footer, recurring links and upload settings. The studio assembles those sections locally.",
];

function invalid(message) {
  return Object.assign(new Error(message), { statusCode: 400 });
}

function text(value, name, max, multiline = false) {
  const controls = multiline ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/ : /[\x00-\x1f\x7f]/;
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || /[<>]/.test(value) || controls.test(value)) {
    throw invalid(`${name} must contain 1–${max} characters of plain text.`);
  }
  return value.trim().replace(/\r\n?/g, "\n");
}

export function creativeTagList(values) {
  if (!Array.isArray(values) || values.length > 100) throw invalid("Tags must be an array of up to 100 strings.");
  return values.map((value) => {
    const tag = text(value, "Each tag", 500);
    if (/[,#]/.test(tag)) throw invalid("Each tag must be a separate string without commas or hashtag markers.");
    return tag;
  });
}

export function creativeHashtagList(values) {
  if (!Array.isArray(values) || values.length > CREATIVE_LIMITS.finalHashtagCount) throw invalid("Use an array of at most five hashtags.");
  return values.map((value) => {
    const hashtag = text(value, "Each hashtag", 100);
    if (!/^#[\p{L}\p{N}_]+$/u.test(hashtag)) throw invalid("Hashtags need a leading # followed by letters, numbers or underscores.");
    return hashtag;
  });
}

export function uniqueCreativeTerms(values) {
  const seen = new Set();
  return values.filter((value) => {
    const key = value.normalize("NFKC").toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function validateCreativeTagBudget(tags) {
  const length = tags.join(",").length + tags.filter((tag) => /\s/.test(tag)).length * 2;
  if (length > CREATIVE_LIMITS.finalTagCharacters) throw invalid("Combined tags exceed 500 characters including separators and quotes for multiword tags.");
}

export function parseCreativeResponse(raw) {
  if (typeof raw !== "string") throw invalid("Choose a JSON response file.");
  if (Buffer.byteLength(raw, "utf8") > CREATIVE_RESPONSE_MAX_BYTES) {
    throw Object.assign(new Error("Creative response exceeds the 64 KiB import limit."), { statusCode: 413 });
  }
  let value;
  try { value = JSON.parse(raw.replace(/^\uFEFF/, "")); }
  catch { throw invalid("Creative response is not valid JSON."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid("The creative response must be a JSON object.");
  for (const field of Object.keys(value)) if (!RESPONSE_FIELDS.includes(field)) throw invalid(`Unexpected creative response field: ${field}.`);
  if (value.schemaVersion !== 1) throw invalid("Unsupported creative response schemaVersion. Expected 1.");
  for (const field of ["briefId", "sourceSnapshot"]) {
    if (typeof value[field] !== "string" || !/^[a-f0-9]{64}$/.test(value[field])) throw invalid(`Copy ${field} unchanged from the brief.`);
  }
  if (!["compilation", "individual"].includes(value.metadataType)) throw invalid("Unsupported creative metadataType.");
  const title = text(value.title, "Creative title", 100);
  const description = text(value.description, "Creative description", 5000, true);
  const recommendations = Object.hasOwn(value, "listeningRecommendations") ? value.listeningRecommendations : [];
  if (!Array.isArray(recommendations) || recommendations.length > 5) throw invalid("Listening recommendations must be an array of up to five strings.");
  const listeningRecommendations = recommendations.map((item) => text(item, "Listening recommendation", 240));
  const tags = creativeTagList(value.tags);
  const hashtags = creativeHashtagList(value.hashtags);
  if (uniqueCreativeTerms(tags).length !== tags.length || uniqueCreativeTerms(hashtags).length !== hashtags.length) {
    throw invalid("Remove duplicate tags or hashtags, including differences in capitalization.");
  }
  validateCreativeTagBudget(tags);
  return { ...value, title, description, listeningRecommendations, tags, hashtags };
}

export function validateCreativeDuration(title, seconds, label) {
  const expectedLabel = label?.toLowerCase().replace(/s$/, "");
  const unitClaims = title.matchAll(/\b(\d+(?:[.,]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|an|a)[\s-]*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/gi);
  const clockClaims = [...title.matchAll(/\b\d{1,3}:\d{2}(?::\d{2})?\b/g)];
  const claims = [...unitClaims];
  if (claims.length + clockClaims.length > 1) throw invalid("Use only the verified duration label in the creative title.");
  for (const [, amount, unit] of claims) {
    const normalizedUnit = /^(hour|hr|h)/i.test(unit) ? "hour" : /^(min|m)/i.test(unit) ? "minute" : "second";
    if (!expectedLabel || `${amount} ${normalizedUnit}` !== expectedLabel) {
      throw invalid(label ? `Use the verified duration label “${label}” in the title or omit the duration.` : "Omit duration claims when the studio has no verified duration label.");
    }
  }
  for (const [clock] of clockClaims) {
    const parts = clock.split(":").map(Number);
    const duration = parts.reduce((total, part) => total * 60 + part, 0);
    if (!Number.isFinite(seconds) || parts.slice(1).some((part) => part >= 60) || duration !== Math.round(seconds)) {
      throw invalid("Title timestamp does not match the verified duration. Use the duration label or omit it.");
    }
  }
}

export function validateCreativeProse(prose, localSections) {
  if (/(?:^|\n)\s*(?:[-*]\s*)?(?:\[?\d{1,3}:\d{2}|(?:chapters|track\s*list|(?:production\s+)?credits|(?:ai|synthetic.content)\s+disclosure)\b)/im.test(prose) ||
      /\b(?:Google Lyria|AI[- ]generated|generated (?:with|by|using) (?:AI|Google))\b/i.test(prose) ||
      /(?:^|\s)#[\p{L}\p{N}_]/u.test(prose)) {
    throw invalid("Keep timestamps, tracklists, production credits, disclosures and hashtags out of creative prose. The studio assembles them.");
  }
  const normalize = (value) => value.trim().replace(/\s+/g, " ").toLowerCase();
  const normalized = normalize(prose);
  if (localSections.some((section) => {
    if (!section) return false;
    const local = normalize(section);
    return local.length >= 8 ? normalized.includes(local) : normalized === local;
  })) {
    throw invalid("Creative prose duplicates a locally assembled section. Remove saved opening, credit, branding, links or footer text from the response.");
  }
}
