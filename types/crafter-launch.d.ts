import type { DetailedHTMLProps, HTMLAttributes } from "react";

interface CrafterLaunchAttributes
  extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  placement: string;
  lang?: string;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "crafter-launch": CrafterLaunchAttributes;
    }
  }
}

export {};
