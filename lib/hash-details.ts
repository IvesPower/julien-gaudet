/** The month or year a URL hash points to: "#2026-11" → "2026-11". */
export function hashTarget(hash: string): string | undefined {
  return /^#(\d{4}(?:-(?:0[1-9]|1[0-2]))?)$/.exec(hash)?.[1];
}
