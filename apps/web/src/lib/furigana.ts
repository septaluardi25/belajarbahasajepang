export type FuriganaSegment =
  | { type: "plain"; text: string }
  | { type: "ruby"; base: string; reading: string };

const FURIGANA_TOKEN_REGEX = /\{([^|{}]+)\|([^|{}]+)\}/g;

/**
 * Memecah string berformat "{漢字|かんじ}を{食|た}べます" menjadi array segmen
 * plain text dan ruby (kanji + bacaan furigana).
 */
export function parseFurigana(input: string): FuriganaSegment[] {
  if (!input) return [];

  const segments: FuriganaSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(FURIGANA_TOKEN_REGEX)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      segments.push({
        type: "plain",
        text: input.slice(lastIndex, matchIndex),
      });
    }

    const base = match[1]?.trim() ?? "";
    const reading = match[2]?.trim() ?? "";
    if (base && reading) {
      segments.push({
        type: "ruby",
        base,
        reading,
      });
    } else if (base) {
      segments.push({
        type: "plain",
        text: base,
      });
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: "plain",
      text: input.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Mengambil teks Jepang bersih (menggunakan bacaan kana atau kanji asli)
 * untuk keperluan Web Speech API (TTS).
 */
export function stripFuriganaForSpeech(input: string): string {
  return input.replace(FURIGANA_TOKEN_REGEX, "$2");
}
