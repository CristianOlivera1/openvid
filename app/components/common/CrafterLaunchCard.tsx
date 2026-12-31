"use client";

import { usePathname } from "@/navigation";

const EXCLUDED_PREFIXES = ["/login", "/auth", "/donate", "/editor"];

export function CrafterLaunchCard() {
  const pathname = usePathname();
  const isExcluded = EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isExcluded) {
    return null;
  }

  return (
    <crafter-launch
      placement="02qpH1cEWZSkjtVz"
      suppressHydrationWarning
    ></crafter-launch>
  );
}
