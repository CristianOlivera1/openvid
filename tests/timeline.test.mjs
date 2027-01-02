import test from "node:test";
import assert from "node:assert/strict";
import { remapOverlaysAfterClipChange } from "../lib/timeline-overlay-remap.ts";
import { reorderVideoClipAt, resequenceClips, restoreClipTrim, rippleTrimClip } from "../types/video-track.types.ts";
import { formatPreciseTime, formatRulerTime, getRulerMarkers, getRulerStep, getTimelineZoomRatio, stepFrame } from "../lib/timeline-scale.ts";
import { trimAudioTrackStart } from "../lib/audio.utils.ts";

const clip = (id, startTime, trimEnd = 10, trimStart = 0, duration = 10) => ({
  id, libraryVideoId: id, name: id, startTime, duration, trimStart, trimEnd,
});
const clips = [clip("a", 0), clip("b", 10)];
const audio = (startTime, duration) => ({ id: "music", audioId: "m", name: "m", startTime, duration, volume: 1, loop: false });
const zoom = (startTime, endTime, extra = {}) => ({ id: `z${startTime}`, startTime, endTime, zoomLevel: 3, speed: 5, focusX: 50, focusY: 50, ...extra });
const text = (startTime, endTime) => ({ id: "text", type: "text", startTime, endTime });
const remap = (newClips, overlays, oldClips = clips) => remapOverlaysAfterClipChange({
  oldClips, newClips, zoomFragments: [], zoomMovements: [], audioTracks: [], canvasElements: [],
  motionFragments: [], mockupCameraKeyframes: [], cameraOverlayKeyframes: [], ...overlays,
});
const times = (items) => items.map(({ startTime, endTime }) => [startTime, endTime]);
const withoutFirst = resequenceClips([clips[1]]).clips;
const swapped = reorderVideoClipAt(clips, "b", "a", false).clips;

test("music keeps its position and only shrinks to the new end", () => {
  const trimmed = rippleTrimClip(clips, "b", { trimEnd: 8 });
  const [track] = remap(trimmed, { audioTracks: [audio(0, 20)] }).audioTracks;
  assert.deepEqual([track.startTime, track.duration], [0, 18]);
  const [short] = remap(trimmed, { audioTracks: [audio(3, 5)] }).audioTracks;
  assert.deepEqual([short.startTime, short.duration], [3, 5]);
});

test("music survives reordering and deleting clips", () => {
  assert.equal(remap(swapped, { audioTracks: [audio(0, 20)] }).audioTracks[0].duration, 20);
  assert.equal(remap(withoutFirst, { audioTracks: [audio(0, 20)] }).audioTracks[0].duration, 10);
  assert.equal(remap(withoutFirst, { audioTracks: [audio(12, 4)] }).audioTracks.length, 0);
});

test("zooms follow their clip and the ones on a deleted clip disappear", () => {
  const zoomFragments = [zoom(2, 5), zoom(12, 15)];
  assert.deepEqual(times(remap(withoutFirst, { zoomFragments }).zoomFragments), [[2, 5]]);
  assert.equal(remap(withoutFirst, { zoomFragments }).zoomFragments[0].id, "z12");
  assert.deepEqual(times(remap(swapped, { zoomFragments }).zoomFragments), [[2, 5], [12, 15]]);
  assert.equal(remap(swapped, { zoomFragments }).zoomFragments[0].id, "z12");
});

test("trimming and restoring the head keeps zooms on the same content", () => {
  const trimmed = rippleTrimClip(clips, "a", { trimStart: 2 });
  const { zoomFragments } = remap(trimmed, { zoomFragments: [zoom(3, 6), zoom(12, 15)] });
  assert.deepEqual(times(zoomFragments), [[1, 4], [10, 13]]);
  const restored = remap(restoreClipTrim(trimmed, "a"), { zoomFragments }, trimmed);
  assert.deepEqual(times(restored.zoomFragments), [[3, 6], [12, 15]]);
});

test("movements shift with their zoom", () => {
  const zoomFragments = [zoom(12, 18, { movementEnabled: true })];
  const zoomMovements = [{ id: "m", zoomFragmentId: "z12", name: "m", startTime: 14.5, endTime: 15.5, focusX: 1, focusY: 1 }];
  const trimmed = rippleTrimClip(clips, "a", { trimEnd: 7 });
  assert.deepEqual(times(remap(trimmed, { zoomFragments, zoomMovements }).zoomMovements), [[11.5, 12.5]]);
});

test("elements spanning several clips keep covering them", () => {
  const trimmed = rippleTrimClip(clips, "a", { trimEnd: 8 });
  assert.deepEqual(times(remap(trimmed, { canvasElements: [text(0, 20)] }).canvasElements), [[0, 18]]);
  assert.deepEqual(times(remap(swapped, { canvasElements: [text(0, 20)] }).canvasElements), [[0, 20]]);
  assert.deepEqual(times(remap(withoutFirst, { canvasElements: [text(5, 15)] }).canvasElements), [[0, 5]]);
});

test("camera keyframes follow their clip without collapsing", () => {
  const keyframes = [0, 1, 5, 12].map((time) => ({ id: `k${time}`, time }));
  const ids = (result) => result.cameraOverlayKeyframes.map(({ id, time }) => [id, time]);
  assert.deepEqual(ids(remap(withoutFirst, { cameraOverlayKeyframes: keyframes })), [["k12", 2]]);
  const trimmed = rippleTrimClip(clips, "a", { trimStart: 2 });
  assert.deepEqual(ids(remap(trimmed, { cameraOverlayKeyframes: keyframes })), [["k1", 0], ["k5", 3], ["k12", 10]]);
  assert.deepEqual(
    remap(swapped, { mockupCameraKeyframes: keyframes }).mockupCameraKeyframes.map(({ id, time }) => [id, time]),
    [["k12", 2], ["k0", 10], ["k1", 11], ["k5", 15]],
  );
});

test("removing every clip leaves overlays untouched", () => {
  assert.equal(remap([], { audioTracks: [audio(0, 20)] }).audioTracks.length, 1);
});

test("zoom goes from fitting the window to a fixed pixel density", () => {
  for (const duration of [60, 600, 3600]) {
    assert.equal(getTimelineZoomRatio(1, 1200, duration), 1);
    assert.ok(Math.abs((1200 * getTimelineZoomRatio(10, 1200, duration)) / duration - 200) < 1e-6);
  }
  assert.equal(getTimelineZoomRatio(10, 1200, 5), 2.5);
  assert.equal(getTimelineZoomRatio(5, 0, 0), 1);
});

test("ruler uses round steps and only builds visible markers", () => {
  assert.deepEqual(getRulerMarkers(10, 120, 0, 1200).map((m) => m.time), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(getRulerStep(2), 60);
  assert.equal(getRulerStep(200), 0.5);
  const visible = getRulerMarkers(3600, 200, 360000, 361200);
  assert.ok(visible.length < 20);
  assert.equal(visible[0].time, 1800);
  assert.equal(getRulerMarkers(10, 120, 0, 1200).at(-1).align, "end");
});

test("formats ruler and clock times", () => {
  assert.equal(formatRulerTime(61.5, 0.5), "01:01.5");
  assert.equal(formatRulerTime(90, 10), "01:30");
  assert.equal(formatPreciseTime(65.37), "01:05.37");
  assert.equal(formatPreciseTime(NaN), "00:00.00");
});

test("steps exactly one frame", () => {
  assert.equal(stepFrame(1, 1), 31 / 30);
  assert.equal(stepFrame(0, -1), 0);
  assert.equal(stepFrame(stepFrame(2.2, 1), -1), 2.2);
});

test("trimming the start of an audio skips its beginning", () => {
  const track = audio(4, 10);
  assert.deepEqual(trimAudioTrackStart(track, 6, 0, 0.1), { startTime: 6, duration: 8, trimStart: 2 });
  assert.deepEqual(trimAudioTrackStart(track, 1, 0, 0.1), { startTime: 4, duration: 10, trimStart: 0 });
  assert.deepEqual(trimAudioTrackStart({ ...track, trimStart: 3 }, 0, 2, 0.1), { startTime: 2, duration: 12, trimStart: 1 });
});
