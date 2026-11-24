/**
 * Memastikan target redirect (?next=...) selalu rute internal relatif
 * untuk mencegah kerentanan Open Redirect (ISS-03 B1).
 */
export function getSafeNextPath(
  rawNext: string | null | undefined,
  fallback = "/dasbor",
): string {
  if (!rawNext) {
    return fallback;
  }
  const trimmed = rawNext.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/\\")
  ) {
    return trimmed;
  }
  return fallback;
}
