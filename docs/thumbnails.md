# Compilation thumbnails

After the output MP4 and its provenance are saved, FFmpeg extracts a still from the completed video. If extraction fails, the MP4 remains available and the assembly panel shows a warning. Select that completed MP4 in **YouTube Uploads** to check for an existing thumbnail or generate a default. You can also explicitly retry, restore the automatic choice, preview a different frame before applying it, or import a JPEG or PNG. These local controls work without Google authorization.

## Frame selection and output

New renders record the inspected visual loop duration with the MP4 fingerprint. The first candidate is the midpoint of that loop, limited to the actual video duration. Without retained loop information, the fallback starts around one-third of the video or at three seconds, whichever is earlier. The service checks a bounded set of alternate timestamps and rejects undecodable, near-black or nearly uniform samples. Very short clips can fall back to their first frame. The recorded timestamp is the requested extraction position in seconds. FFmpeg chooses the decodable frame at or after that position.

The image fits into 1280 × 720 while preserving display aspect ratio. Black padding fills the remaining area. The service probes the resulting JPEG and uses up to three compression settings to keep it below 2,000,000 bytes. It adds no overlays. Custom images use the same output format and must contain decodable JPEG or PNG data smaller than 2 MB, at most 8192 pixels on each side and at most 32 megapixels.

## Local storage

The ignored `output/thumbnails/` directory holds immutable JPEGs and JSON descriptors with UUID filenames. An atomic pointer per video filename identifies the active thumbnail. Every association is verified against both the full MP4 fingerprint and the JPEG fingerprint. A stale, missing or damaged image is regenerated when the completed video is selected. A failed replacement keeps the previous active thumbnail. Publication uses same-filesystem hard links, supported on NTFS and the Linux filesystems used in CI.

The service retains earlier images and frame previews so a saved upload can still verify the exact approved image. There is no automatic pruning. Back up the managed directory together with the existing output and upload records. If an approved image is damaged, the saved upload retry will refuse it. Restore that exact image from backup or set a replacement manually in YouTube Studio.

## Private upload and retry

The upload review includes the thumbnail identity and fingerprint. Changing the active thumbnail requires a new plan. A completed video is saved to the encrypted upload records before the application sends its approved JPEG to the exact YouTube video ID. The thumbnail result is recorded independently. The existing upload OAuth scope covers this request, and applying a thumbnail consumes YouTube Data API quota. [Google’s thumbnail endpoint and authorization reference](https://developers.google.com/youtube/v3/docs/thumbnails/set)

If thumbnail application fails, check the recorded message and the private video in YouTube Studio. **Retry thumbnail upload** verifies the saved channel, local video and thumbnail before attempting to set the image on the existing video ID. It creates no upload session. A legacy completed upload without a saved thumbnail can use its current verified local thumbnail on explicit retry. Expired authorization may require reconnecting the original channel, and the channel must be eligible for custom thumbnails. Interrupted or uncertain thumbnail operations are never resumed automatically.

## Thematic branding

Deterministic and creative descriptions start with one standalone saved or grounded thematic opening, followed by a blank line. A saved project or track opening is preserved as written. The legacy introduction template `Music for {mood_or_scene}.` is skipped when the thematic opening is valid, and other saved branding remains in use. If a valid opening cannot be established, enter a project opening or track override. Approval checks the source-bound opening, while manual private upload planning checks that the description starts with one valid `Music for …` sentence and contains no second thematic opening.

## Manual acceptance

1. Select a completed compilation in **YouTube Uploads** while disconnected from Google. Verify the thumbnail appears and that reselecting the same MP4 keeps the thumbnail. For a newly rendered test compilation, check the assembly result too.
2. Preview another timestamp and verify the active image only changes after **Use this frame**. Import a JPEG or PNG, try a malformed image, and verify the last successful image remains. Restore the automatic thumbnail.
3. Generate metadata with the legacy introduction template saved. Verify the single thematic opening, retained credits and footer, and unchanged chapter timestamps. Try removing or duplicating the opening before approval and in the private upload description. Both should be rejected.
4. Check the thumbnail in the reviewed upload plan when a channel is connected. The automated suite uses mocked YouTube transport for upload, thumbnail application and retry.
