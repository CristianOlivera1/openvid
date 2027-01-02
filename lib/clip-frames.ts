import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from "mediabunny";
import { resolveClipFrame } from "@/lib/ffmpeg.utils";
import type { VideoTrackClip } from "@/types/video-track.types";

const MEDIA_TIMEOUT_MS = 10_000;

interface ClipDecoder {
    input: Input;
    sink: VideoSampleSink;
    firstTimestamp: number;
}

function waitForMediaEvent(video: HTMLVideoElement, event: "loadeddata" | "seeked", action: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const settle = (error?: Error) => {
            clearTimeout(timeout);
            video.removeEventListener(event, onEvent);
            video.removeEventListener("error", onError);
            if (error) reject(error);
            else resolve();
        };
        const onEvent = () => settle();
        const onError = () => settle(new Error("Failed to load a timeline clip"));
        const timeout = setTimeout(() => settle(new Error("Timed out reading a timeline clip")), MEDIA_TIMEOUT_MS);
        video.addEventListener(event, onEvent);
        video.addEventListener("error", onError);
        action();
    });
}

async function openDecoder(blob: Blob): Promise<ClipDecoder | null> {
    const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    try {
        const [track] = await input.getVideoTracks();
        if (track && (await track.canDecode())) {
            return { input, sink: new VideoSampleSink(track), firstTimestamp: await track.getFirstTimestamp() };
        }
    } catch (error) {
        console.warn("WebCodecs clip decoder failed, falling back to the video element:", error);
    }
    input.dispose();
    return null;
}

export async function* readClipFrames(
    video: HTMLVideoElement,
    clips: VideoTrackClip[],
    clipBlobs: Map<string, Blob>,
    timelineTimes: number[],
): AsyncGenerator<VideoFrame | undefined, void, unknown> {
    const decoders = new Map<string, ClipDecoder | null>();
    const frames = timelineTimes.map((time) => resolveClipFrame(clips, time));
    let loadedVideoId: string | null = null;
    let loadedUrl: string | null = null;

    try {
        for (let start = 0; start < frames.length;) {
            const { clip } = frames[start];
            let end = start + 1;
            while (end < frames.length && frames[end].clip === clip) end++;
            const times = frames.slice(start, end).map((frame) => frame.clipTime);
            start = end;

            const blob = clipBlobs.get(clip.libraryVideoId);
            if (!blob) throw new Error(`Missing video for clip "${clip.name}"`);
            if (!decoders.has(clip.libraryVideoId)) decoders.set(clip.libraryVideoId, await openDecoder(blob));
            const decoder = decoders.get(clip.libraryVideoId);

            if (decoder) {
                const { sink, firstTimestamp } = decoder;
                for await (const sample of sink.samplesAtTimestamps(times.map((time) => Math.max(time, firstTimestamp)))) {
                    const frame = sample?.toVideoFrame();
                    sample?.close();
                    yield frame;
                }
                continue;
            }

            if (loadedVideoId !== clip.libraryVideoId) {
                const previousUrl = loadedUrl;
                const url = URL.createObjectURL(blob);
                loadedUrl = url;
                loadedVideoId = clip.libraryVideoId;
                video.pause();
                await waitForMediaEvent(video, "loadeddata", () => { video.src = url; });
                if (previousUrl) URL.revokeObjectURL(previousUrl);
            }
            for (const time of times) {
                if (Math.abs(video.currentTime - time) > 0.0001) {
                    await waitForMediaEvent(video, "seeked", () => { video.currentTime = time; });
                }
                yield undefined;
            }
        }
    } finally {
        for (const decoder of decoders.values()) decoder?.input.dispose();
        if (loadedUrl) URL.revokeObjectURL(loadedUrl);
    }
}
