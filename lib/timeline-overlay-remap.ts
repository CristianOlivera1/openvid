import type { VideoTrackClip } from "@/types/video-track.types";
import type { ZoomFragment, ZoomMovement } from "@/types/zoom.types";
import type { AudioTrack } from "@/types/audio.types";
import type { CanvasElement } from "@/types/canvas-elements.types";
import type { MockupMotionFragment } from "@/lib/mockup-motion";
import type { MockupCameraKeyframe } from "@/lib/viewer-controls3d";
import type { CameraOverlayKeyframe } from "@/lib/camera-overlay-animation";
import { getFragmentHoldBounds } from "../types/zoom.types";

const TIME_EPSILON = 0.001;
const MIN_INTERVAL_DURATION = 0.01;
const MIN_KEYFRAME_GAP = 0.06;

interface ClipRange {
    oldStart: number;
    oldEnd: number;
    newStart: number;
    newEnd: number;
    trimShift: number;
    removed: boolean;
}

interface Interval {
    start: number;
    end: number;
}

interface ClipLayout {
    ranges: ClipRange[];
    reordered: boolean;
}

function buildClipLayout(oldClips: VideoTrackClip[], newClips: VideoTrackClip[]): ClipLayout {
    const newById = new Map(newClips.map(c => [c.id, c]));
    const ranges: ClipRange[] = [];
    let cursor = 0;
    let previousStart = -Infinity;
    let reordered = false;

    for (const oldClip of [...oldClips].sort((a, b) => a.startTime - b.startTime)) {
        const oldEnd = oldClip.startTime + (oldClip.trimEnd - oldClip.trimStart);
        const newClip = newById.get(oldClip.id);
        if (!newClip) {
            ranges.push({ oldStart: oldClip.startTime, oldEnd, newStart: cursor, newEnd: cursor, trimShift: 0, removed: true });
            continue;
        }
        const newEnd = newClip.startTime + (newClip.trimEnd - newClip.trimStart);
        if (newClip.startTime < previousStart) reordered = true;
        previousStart = newClip.startTime;
        cursor = newEnd;
        ranges.push({
            oldStart: oldClip.startTime,
            oldEnd,
            newStart: newClip.startTime,
            newEnd,
            trimShift: newClip.trimStart - oldClip.trimStart,
            removed: false,
        });
    }

    return { ranges, reordered };
}

function findRange(time: number, ranges: ClipRange[], edge: "start" | "end"): ClipRange {
    if (edge === "end") {
        return ranges.find(r => time <= r.oldEnd + TIME_EPSILON) ?? ranges[ranges.length - 1];
    }
    return ranges.find(r => time < r.oldEnd - TIME_EPSILON) ?? ranges[ranges.length - 1];
}

function projectTime(time: number, range: ClipRange): number {
    return range.newStart + (time - range.oldStart) - range.trimShift;
}

function mapTime(time: number, range: ClipRange): number {
    return Math.max(range.newStart, Math.min(range.newEnd, projectTime(time, range)));
}

function mapInterval(interval: Interval, layout: ClipLayout, anchorTime = (interval.start + interval.end) / 2): Interval | null {
    const { ranges, reordered } = layout;
    if (interval.end <= interval.start) return null;

    const startRange = reordered ? findRange(anchorTime, ranges, "start") : findRange(interval.start, ranges, "start");
    const endRange = reordered ? startRange : findRange(interval.end, ranges, "end");
    const start = mapTime(interval.start, startRange);
    const end = mapTime(interval.end, endRange);

    return end - start > MIN_INTERVAL_DURATION ? { start, end } : null;
}

function spansMultipleClips(interval: Interval, ranges: ClipRange[]): boolean {
    return findRange(interval.start, ranges, "start") !== findRange(interval.end, ranges, "end");
}

function remapKeyframes<T extends { time: number }>(keyframes: T[], { ranges }: ClipLayout): T[] {
    const candidates = keyframes
        .map(keyframe => {
            const range = findRange(keyframe.time, ranges, "start");
            const time = mapTime(keyframe.time, range);
            return { keyframe, time, removed: range.removed, shift: Math.abs(projectTime(keyframe.time, range) - time) };
        })
        .filter(candidate => !candidate.removed)
        .sort((a, b) => a.shift - b.shift);

    const kept: T[] = [];
    for (const { keyframe, time, shift } of candidates) {
        if (shift > TIME_EPSILON && kept.some(item => Math.abs(item.time - time) < MIN_KEYFRAME_GAP)) continue;
        kept.push({ ...keyframe, time });
    }
    return kept.sort((a, b) => a.time - b.time);
}

function fitAudioTracks(tracks: AudioTrack[], totalDuration: number): AudioTrack[] {
    return tracks.flatMap(track => {
        const available = totalDuration - track.startTime;
        if (available <= MIN_INTERVAL_DURATION) return [];
        return [track.duration > available ? { ...track, duration: available } : track];
    });
}

export interface TimelineOverlays {
    zoomFragments: ZoomFragment[];
    zoomMovements: ZoomMovement[];
    audioTracks: AudioTrack[];
    canvasElements: CanvasElement[];
    motionFragments: MockupMotionFragment[];
    mockupCameraKeyframes: MockupCameraKeyframe[];
    cameraOverlayKeyframes: CameraOverlayKeyframe[];
}

export interface RemapOverlaysInput extends TimelineOverlays {
    oldClips: VideoTrackClip[];
    newClips: VideoTrackClip[];
}

export function remapOverlaysAfterClipChange(input: RemapOverlaysInput): TimelineOverlays {
    const { oldClips, newClips, ...overlays } = input;
    const layout = buildClipLayout(oldClips, newClips);
    const { ranges, reordered } = layout;

    const layoutChanged = newClips.length !== oldClips.length
        || ranges.some(r => r.removed || r.newStart !== r.oldStart || r.newEnd !== r.oldEnd || r.trimShift !== 0);
    if (!layoutChanged || oldClips.length === 0 || newClips.length === 0) return overlays;

    const zoomFragments: ZoomFragment[] = [];
    const zoomMovements: ZoomMovement[] = [];
    for (const fragment of overlays.zoomFragments) {
        const mapped = mapInterval({ start: fragment.startTime, end: fragment.endTime }, layout);
        if (!mapped) continue;
        const nextFragment = { ...fragment, startTime: mapped.start, endTime: mapped.end };
        const hold = getFragmentHoldBounds(nextFragment);
        const anchorTime = (fragment.startTime + fragment.endTime) / 2;

        const movements = overlays.zoomMovements
            .filter(movement => movement.zoomFragmentId === fragment.id)
            .flatMap(movement => {
                const interval = mapInterval({ start: movement.startTime, end: movement.endTime }, layout, anchorTime);
                if (!interval) return [];
                const startTime = Math.max(hold.start, interval.start);
                const endTime = Math.min(hold.end, interval.end);
                return endTime - startTime > MIN_INTERVAL_DURATION ? [{ ...movement, startTime, endTime }] : [];
            });

        zoomMovements.push(...movements);
        zoomFragments.push(nextFragment.movementEnabled && movements.length === 0
            ? { ...nextFragment, movementEnabled: false }
            : nextFragment);
    }

    const canvasElements = overlays.canvasElements.flatMap(element => {
        if (element.endTime === undefined) return [element];
        const interval = { start: element.startTime ?? 0, end: element.endTime };
        if (reordered && spansMultipleClips(interval, ranges)) return [element];
        const mapped = mapInterval(interval, layout);
        return mapped ? [{ ...element, startTime: mapped.start, endTime: mapped.end } as CanvasElement] : [];
    });

    const motionFragments = overlays.motionFragments.flatMap(fragment => {
        const mapped = mapInterval({ start: fragment.startTime, end: fragment.endTime }, layout);
        return mapped ? [{ ...fragment, startTime: mapped.start, endTime: mapped.end }] : [];
    });

    const totalDuration = Math.max(...newClips.map(c => c.startTime + (c.trimEnd - c.trimStart)));

    return {
        zoomFragments: zoomFragments.sort((a, b) => a.startTime - b.startTime),
        zoomMovements,
        audioTracks: fitAudioTracks(overlays.audioTracks, totalDuration),
        canvasElements,
        motionFragments,
        mockupCameraKeyframes: remapKeyframes(overlays.mockupCameraKeyframes, layout),
        cameraOverlayKeyframes: remapKeyframes(overlays.cameraOverlayKeyframes, layout),
    };
}
