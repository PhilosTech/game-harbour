import type { ComponentType, SVGProps } from "react";
import { LivingChroniclesIcon } from "@/ecosystems/living-chronicles/components/living-chronicles-icon";
import { routes } from "@/lib/routes";

export type EcosystemStatus = "active" | "coming-soon";

export type Ecosystem = {
  slug: string;
  // Full i18n keys, resolved with the root translator.
  nameKey: string;
  descriptionKey: string;
  route: (locale: string) => string;
  status: EcosystemStatus;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Landscape card picture, path under `public/`. */
  cover: string;
};

export const ecosystems: readonly Ecosystem[] = [
  {
    slug: "living-chronicles",
    nameKey: "chronicles.name",
    descriptionKey: "chronicles.description",
    route: routes.chronicles.landing,
    status: "active",
    icon: LivingChroniclesIcon,
    cover: "/images/portal/living-chronicles.webp",
  },
];
