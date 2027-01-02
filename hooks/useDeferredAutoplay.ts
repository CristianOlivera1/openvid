import { useEffect, type RefObject } from "react";

export function useDeferredAutoplay(ref: RefObject<HTMLVideoElement | null>): void {
  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    let shouldResume = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!shouldResume) return;
        shouldResume = false;
        video.play().catch(() => undefined);
      } else if (!video.paused) {
        shouldResume = true;
        video.pause();
      }
    });
    const start = () => observer.observe(video);

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      observer.disconnect();
    };
  }, [ref]);
}
