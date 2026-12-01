# Creative metadata JSON, version 1

The studio exports a creative brief for one selected compilation or individual recording. An external author returns a separate creative response. The studio validates and previews that response locally. Importing a response does not approve it.

## Brief

| Field | Contents |
| --- | --- |
| `schemaVersion` | Integer `1`. |
| `briefId`, `sourceSnapshot` | Opaque 64-character lowercase hex strings. Both must be copied unchanged into the response. |
| `metadataType` | `compilation` or `individual`. |
| `source` | Selected project ID, and track or mix ID as appropriate. Compilations include inspected duration and provenance status. Individual-track briefs omit duration because this workflow fingerprints the recording without probing its musical or timing characteristics. |
| `project`, `thematicOpening`, `intendedTracks` | Saved creative context. Track entries are in verified timeline order, or saved mix order for legacy sources. Prompts are intentions rather than independent audio analysis. |
| `channelStyle`, `genreAnalysis` | Approved style context, grounded genre evidence, and separate mandatory and optional tags and hashtags. |
| `creativeEvidence`, `limits`, `instructions`, `responseSchema` | Guidance and response contract for the external author. |

The export uses a field allowlist. It omits credentials, machine paths, media contents, account state, source filenames and other projects. Review the brief before sharing. User-entered creative prose may contain information you choose to keep private.

## Response

| Field | Validation |
| --- | --- |
| `schemaVersion` | Integer `1`. |
| `briefId`, `sourceSnapshot`, `metadataType` | Copy directly from the brief. |
| `title` | Required plain text, 1–100 characters. Use the supplied duration label if making a duration claim. A numeric clock duration must match the verified length to the nearest second. Individual titles should omit duration claims. |
| `description` | Required listener-facing prose. The complete assembled description must fit within 5,000 characters. |
| `listeningRecommendations` | Optional array of up to five plain-text entries, 240 characters each. Use an empty array or omit the field if recommendations are unsupported. |
| `tags` | Array of individual strings without commas or hashtag markers. Final 500-character limit includes separators and quotes for multiword tags. |
| `hashtags` | Array of strings beginning with `#`, followed by letters, digits or underscores. At most five final hashtags. |

Save as UTF-8 JSON, up to 64 KiB. Unexpected fields are rejected. Duplicate tags and hashtags within the response are rejected, and overlaps with mandatory channel terms are merged case-insensitively while retaining the approved spelling. The studio reports over-limit results without dropping content. Leave chapters, tracklists, thematic opening, AI credit, recurring branding and upload settings to the studio. The server checks common prohibited formats and exact local section copies, but cannot independently fact-check free-form prose. Review the result before approval.

The snapshot covers source identity and fingerprint, stored project and recording context, the approved profile, and compilation provenance. A brief is recomputed from saved inputs, so it remains usable across restarts while the inputs are current. MP4 fingerprinting can take time for full-length videos. A stale response needs a new brief. A legacy compilation with incomplete provenance can be previewed without chapters when the existing source validation permits it.

Examples use synthetic identifiers and cannot be imported against a real source. See [example brief](../public/examples/creative-brief-v1.json) and [example response](../public/examples/creative-response-v1.json).

## Manual acceptance

1. Select an existing compilation, or switch to Individual track and select a recording. Export a brief with YouTube disconnected.
2. Open the JSON and check that it contains the selected creative context. Make a response using its identifiers and drop it into the import area. Repeat through the file picker.
3. Check that the preview retains the local opening, credit and branding, and that compilation chapters match the retained timeline. Edit the tags and the description’s final hashtag paragraph. Check that a bad response leaves your edits intact and a valid response asks before replacing them.
4. Change the selected source or save a profile change and try importing the earlier response. The studio should reject it. Restore the same saved inputs or export a new brief as appropriate.
5. Explicitly approve the current draft. For a compilation, verify that **Use in Private Upload** copies the approved text. Stop at the upload form.
