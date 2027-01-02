"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "@/navigation";

const EXCLUDED_PREFIXES = ["/login", "/auth", "/donate", "/editor"];
const INTERACTION_EVENTS = ["pointerdown", "keydown", "scroll", "touchstart"] as const;

export function CrafterLaunchCard() {
  const pathname = usePathname();
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const handleInteraction = () => {
      controller.abort();
      setHasInteracted(true);
    };
    for (const event of INTERACTION_EVENTS) {
      window.addEventListener(event, handleInteraction, {
        passive: true,
        signal: controller.signal,
      });
    }
    return () => controller.abort();
  }, []);

  const isExcluded = EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isExcluded || !hasInteracted) {
    return null;
  }

  return (
    <>
      <Script type="module" src="https://launchcard.crafter.run/v1.js" />
      <crafter-launch placement="02qpH1cEWZSkjtVz"></crafter-launch>
    </>
  );
}
