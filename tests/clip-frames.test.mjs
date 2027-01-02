import test from "node:test";
import assert from "node:assert/strict";
import { resolveClipFrame } from "../lib/ffmpeg.utils.ts";

const clips = [
  { id: "b", startTime: 2, trimStart: 5, trimEnd: 7 },
  { id: "a", startTime: 0, trimStart: 1, trimEnd: 3 },
];
const at = (time) => {
  const { clip, clipTime } = resolveClipFrame(clips, time);
  return [clip.id, Number(clipTime.toFixed(3))];
};

test("maps timeline time to the source time of each clip", () => {
  assert.deepEqual(at(0), ["a", 1]);
  assert.deepEqual(at(1.5), ["a", 2.5]);
  assert.deepEqual(at(2), ["b", 5]);
  assert.deepEqual(at(3.5), ["b", 6.5]);
});

test("holds the last frame past the end of the timeline", () => {
  assert.deepEqual(at(4), ["b", 6.999]);
  assert.deepEqual(at(10), ["b", 6.999]);
});
