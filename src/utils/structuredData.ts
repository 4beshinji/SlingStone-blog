/** Prevent HTML parser breakout while preserving valid JSON-LD. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
