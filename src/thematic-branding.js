const OPENING = /^Music for [^.!?\n\r<>]+[.!?]$/;
const OCCURRENCE = /(?:^|[.!?]\s+|\n\s*)Music for\b/gi;

export function isThematicOpening(value) {
  return typeof value === "string" && OPENING.test(value) &&
    /[\p{L}\p{N}]/u.test(value.slice(10, -1)) && !/[{}]/.test(value) &&
    !/\bmusic for\b/i.test(value.slice(10));
}

export function hasOneThematicOpening(description) {
  const normalized = description.replace(/\r\n?/g, "\n");
  const separator = normalized.indexOf("\n\n");
  return separator > 0 && isThematicOpening(normalized.slice(0, separator)) &&
    [...normalized.matchAll(OCCURRENCE)].length === 1;
}

export const OPENING_REQUIRED = "The description must begin with exactly one standalone thematic opening in the form “Music for [relevant wording].”, followed by a blank line.";
