/** Editor blocks in the order the host goes through them; the last four make up the review stage. */
export const SECTIONS = ["details", "heroes", "settings", "generate", "scenes", "state", "dice", "addOns"] as const;

export type SectionId = (typeof SECTIONS)[number];

export const REVIEW_SECTIONS = ["scenes", "state", "dice", "addOns"] as const satisfies readonly SectionId[];

export const isReviewSection = (id: SectionId): boolean => (REVIEW_SECTIONS as readonly SectionId[]).includes(id);

export const isSectionId = (value: string): value is SectionId => (SECTIONS as readonly string[]).includes(value);

/** Stage number on screen: 1-4, and 5 for the whole review. */
export const stageNumber = (id: SectionId): number => (isReviewSection(id) ? 5 : SECTIONS.indexOf(id) + 1);
