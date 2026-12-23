/**
 * Says so when a rent is older than the usual last 12 months. Null when it is
 * not. 0 months means every bond since January 2021 was needed.
 */
export function rentWindowNote(months: number | null | undefined): string | null {
  if (months == null || months === 12) return null;
  return months === 0 ? "from bonds since 2021" : `from the last ${months / 12} years`;
}
