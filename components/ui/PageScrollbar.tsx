"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { useLenis } from "lenis/react";

const MIN_THUMB_HEIGHT = 40;

function getMetrics() {
  const { clientHeight, scrollHeight } = document.documentElement;
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  const thumbHeight = Math.max(MIN_THUMB_HEIGHT, (clientHeight * clientHeight) / scrollHeight);
  const maxTop = Math.max(1, clientHeight - thumbHeight);
  const top = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) * maxTop : 0;
  return { maxScroll, maxTop, thumbHeight, top };
}

export function PageScrollbar() {
  const thumbRef = useRef<HTMLDivElement>(null);
  const grabOffsetRef = useRef(0);
  const lenis = useLenis();

  useEffect(() => {
    const update = () => {
      const thumb = thumbRef.current;
      if (!thumb) return;
      const { maxScroll, thumbHeight, top } = getMetrics();
      thumb.style.visibility = maxScroll > 0 ? "visible" : "hidden";
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${top}px)`;
    };
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scrollToPointer = (clientY: number) => {
    const { maxScroll, maxTop } = getMetrics();
    const top = Math.min(maxTop, Math.max(0, clientY - grabOffsetRef.current));
    const target = (top / maxTop) * maxScroll;
    if (lenis) lenis.scrollTo(target, { immediate: true });
    else window.scrollTo(0, target);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const { thumbHeight, top } = getMetrics();
    const isOnThumb = event.clientY >= top && event.clientY <= top + thumbHeight;
    grabOffsetRef.current = isOnThumb ? event.clientY - top : thumbHeight / 2;
    if (!isOnThumb) scrollToPointer(event.clientY);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) scrollToPointer(event.clientY);
  };

  return (
    <div
      data-page-scrollbar
      aria-hidden="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      className="group fixed inset-y-0 right-0 z-50 hidden w-3.5 touch-none select-none pointer-fine:block"
    >
      <div
        ref={thumbRef}
        className="invisible ml-auto mr-0.5 w-2 rounded-full bg-neutral-600 transition-colors group-hover:bg-neutral-500 group-active:bg-neutral-400"
      />
    </div>
  );
}
