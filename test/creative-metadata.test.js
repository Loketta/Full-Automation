import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseCreativeResponse, RESPONSE_SCHEMA, validateCreativeDuration } from "../src/creative-metadata.js";

test("the published examples match the version 1 response contract", async () => {
  const [briefText, responseText] = await Promise.all([
    readFile("public/examples/creative-brief-v1.json", "utf8"),
    readFile("public/examples/creative-response-v1.json", "utf8"),
  ]);
  const brief = JSON.parse(briefText);
  const response = parseCreativeResponse(responseText);
  assert.deepEqual(brief.responseSchema, RESPONSE_SCHEMA);
  for (const key of ["schemaVersion", "briefId", "sourceSnapshot", "metadataType"]) assert.equal(response[key], brief[key]);
  assert.doesNotThrow(() => validateCreativeDuration(response.title, brief.source.durationSeconds, brief.source.durationLabel));
});

test("creative duration claims use the studio label or exact rounded clock duration", () => {
  assert.doesNotThrow(() => validateCreativeDuration("Signal Drift — 1 Hour", 3640.15, "1 Hour"));
  assert.doesNotThrow(() => validateCreativeDuration("Signal Drift — 1:00:40", 3640.15, "1 Hour"));
  assert.throws(() => validateCreativeDuration("Signal Drift — 1:02:00", 3640.15, "1 Hour"), /verified duration/);
  assert.throws(() => validateCreativeDuration("Signal Drift — 2-hour mix", 3640.15, "1 Hour"), /verified duration/);
  assert.throws(() => validateCreativeDuration("Signal Drift — 1 Hour 12 Minutes", 3640.15, "1 Hour"), /verified duration/);
  assert.throws(() => validateCreativeDuration("Signal Drift — three minutes"), /omit duration/i);
});
