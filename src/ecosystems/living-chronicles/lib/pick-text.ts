/** Text in the UI language, falling back to the other one for single-language games. */
export function pickText(ru: string, en: string, locale: string): string {
  return locale === "en" ? en || ru : ru || en;
}
