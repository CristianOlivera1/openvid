import { MAX_ZOOM, MIN_ZOOM } from "../types/player-control.types";

export const TIMELINE_FPS = 30;

const MAX_PIXELS_PER_SECOND = 200;
const MIN_FULL_ZOOM_RATIO = 2.5;
const MIN_LABEL_SPACING_PX = 72;
const MARKER_EDGE_PX = 24;
const RULER_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

export interface RulerMarker {
    time: number;
    position: number;
    align: "start" | "center" | "end";
}

export function getTimelineZoomRatio(zoomLevel: number, fitWidth: number, duration: number): number {
    if (fitWidth <= 0 || duration <= 0) return 1;
    const level = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomLevel));
    const fullRatio = Math.max(MIN_FULL_ZOOM_RATIO, (MAX_PIXELS_PER_SECOND * duration) / fitWidth);
    return fullRatio ** ((level - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM));
}

export function getRulerStep(pixelsPerSecond: number): number {
    return RULER_STEPS.find(step => step * pixelsPerSecond >= MIN_LABEL_SPACING_PX) ?? RULER_STEPS[RULER_STEPS.length - 1];
}

export function getRulerMarkers(duration: number, pixelsPerSecond: number, visibleFrom: number, visibleTo: number): RulerMarker[] {
    if (duration <= 0 || pixelsPerSecond <= 0) return [];
    const step = getRulerStep(pixelsPerSecond);
    const width = duration * pixelsPerSecond;
    const first = Math.max(0, Math.floor(visibleFrom / (step * pixelsPerSecond)));
    const last = Math.min(Math.floor(duration / step + 1e-6), Math.ceil(visibleTo / (step * pixelsPerSecond)));
    const markers: RulerMarker[] = [];
    for (let index = first; index <= last; index++) {
        const time = Number((index * step).toFixed(3));
        const position = time * pixelsPerSecond;
        markers.push({
            time,
            position,
            align: index === 0 ? "start" : position > width - MARKER_EDGE_PX ? "end" : "center",
        });
    }
    return markers;
}

export function formatRulerTime(time: number, step: number): string {
    const tenths = Math.round(time * 10);
    const minutes = Math.floor(tenths / 600).toString().padStart(2, "0");
    const seconds = Math.floor((tenths % 600) / 10).toString().padStart(2, "0");
    return step < 1 ? `${minutes}:${seconds}.${tenths % 10}` : `${minutes}:${seconds}`;
}

export function formatPreciseTime(time: number): string {
    const hundredths = Number.isFinite(time) && time > 0 ? Math.floor(time * 100 + 1e-6) : 0;
    const minutes = Math.floor(hundredths / 6000).toString().padStart(2, "0");
    const seconds = Math.floor((hundredths % 6000) / 100).toString().padStart(2, "0");
    return `${minutes}:${seconds}.${(hundredths % 100).toString().padStart(2, "0")}`;
}

export function stepFrame(time: number, direction: 1 | -1): number {
    const frame = Math.round(time * TIMELINE_FPS) + direction;
    return Math.max(0, frame / TIMELINE_FPS);
}
