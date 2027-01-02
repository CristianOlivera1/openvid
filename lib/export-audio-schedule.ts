export interface AudioSegment {
    startTime: number;
    sourceStart: number;
    duration: number;
}

export interface AudioPlayback {
    when: number;
    offset: number;
    duration: number;
}

export function scheduleAudioSegment(
    segment: AudioSegment,
    rangeStart: number,
    rangeDuration: number,
    speed: number,
): AudioPlayback | null {
    const start = Math.max(segment.startTime, rangeStart);
    const end = Math.min(segment.startTime + segment.duration, rangeStart + rangeDuration);
    if (!(end > start)) return null;

    return {
        when: (start - rangeStart) / speed,
        offset: segment.sourceStart + (start - segment.startTime),
        duration: end - start,
    };
}
