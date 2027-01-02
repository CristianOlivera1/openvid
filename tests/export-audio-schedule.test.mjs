import test from "node:test";
import assert from "node:assert/strict";
import { scheduleAudioSegment } from "../lib/export-audio-schedule.ts";

test("keeps the source trim of a clip", () => {
  assert.deepEqual(
    scheduleAudioSegment({ startTime: 0, sourceStart: 3, duration: 5 }, 0, 5, 1),
    { when: 0, offset: 3, duration: 5 },
  );
});

test("shifts segments relative to the exported range", () => {
  assert.deepEqual(
    scheduleAudioSegment({ startTime: 6, sourceStart: 0, duration: 10 }, 4, 6, 1),
    { when: 2, offset: 0, duration: 4 },
  );
});

test("skips the part of a segment before the range", () => {
  assert.deepEqual(
    scheduleAudioSegment({ startTime: 2, sourceStart: 1, duration: 10 }, 5, 4, 2),
    { when: 0, offset: 4, duration: 4 },
  );
});

test("ignores segments outside the range", () => {
  assert.equal(scheduleAudioSegment({ startTime: 0, sourceStart: 0, duration: 2 }, 2, 5, 1), null);
  assert.equal(scheduleAudioSegment({ startTime: 9, sourceStart: 0, duration: 2 }, 2, 5, 1), null);
});
