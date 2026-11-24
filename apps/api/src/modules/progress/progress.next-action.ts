import type { NextActionDto } from "@samido/shared";

export interface NextActionInput {
  hiraganaRowsCompleted: number;
  hiraganaRowsTotal: number;
  katakanaRowsCompleted: number;
  katakanaRowsTotal: number;
  srsDueCount: number;
  grammarChaptersCompleted: number;
  grammarChaptersTotal: number;
  nextGrammarChapter: number;
}

/**
 * Menentukan rekomendasi langkah berikutnya sesuai urutan prioritas di API_DOCUMENTATION.md §8.2:
 * 1. Jika hiraganaRowsCompleted < hiraganaRowsTotal → /kana/hiragana
 * 2. Jika katakanaRowsCompleted < katakanaRowsTotal → /kana/katakana
 * 3. Jika srsDueCount > 0 → /hafalan
 * 4. Jika grammarChaptersCompleted < grammarChaptersTotal → /tata-bahasa/<bab_berikutnya>
 * 5. Selain itu → /tes/tata-bahasa
 */
export function computeNextAction(input: NextActionInput): NextActionDto {
  if (input.hiraganaRowsCompleted < input.hiraganaRowsTotal) {
    const remaining = input.hiraganaRowsTotal - input.hiraganaRowsCompleted;
    if (input.hiraganaRowsCompleted === 0) {
      return {
        title: "Mulai belajar 46 huruf dasar Hiragana",
        description: `Selesaikan ${input.hiraganaRowsTotal} baris Gojūon Hiragana sebagai pondasi membaca bahasa Jepang.`,
        href: "/kana/hiragana",
      };
    }
    return {
      title: `Lanjutkan Hiragana (${remaining} baris tersisa)`,
      description: `Anda telah menuntaskan ${input.hiraganaRowsCompleted} dari ${input.hiraganaRowsTotal} baris Gojūon Hiragana.`,
      href: "/kana/hiragana",
    };
  }

  if (input.katakanaRowsCompleted < input.katakanaRowsTotal) {
    const remaining = input.katakanaRowsTotal - input.katakanaRowsCompleted;
    if (input.katakanaRowsCompleted === 0) {
      return {
        title: "Lanjut ke 46 huruf dasar Katakana",
        description: `Hiragana tuntas! Kuasai ${input.katakanaRowsTotal} baris Katakana untuk membaca kata serapan.`,
        href: "/kana/katakana",
      };
    }
    return {
      title: `Lanjutkan Katakana (${remaining} baris tersisa)`,
      description: `Anda telah menuntaskan ${input.katakanaRowsCompleted} dari ${input.katakanaRowsTotal} baris Gojūon Katakana.`,
      href: "/kana/katakana",
    };
  }

  if (input.srsDueCount > 0) {
    return {
      title: `Selesaikan ${input.srsDueCount} kartu hafalan hari ini`,
      description: `Ada ${input.srsDueCount} kartu kosakata & kanji yang jatuh tempo untuk diulang.`,
      href: "/hafalan",
    };
  }

  if (input.grammarChaptersCompleted < input.grammarChaptersTotal) {
    const chapter = Math.min(
      Math.max(1, input.nextGrammarChapter),
      input.grammarChaptersTotal,
    );
    return {
      title: `Pelajari Tata Bahasa Bab ${chapter}`,
      description: `Anda telah menyelesaikan ${input.grammarChaptersCompleted} dari ${input.grammarChaptersTotal} bab tata bahasa dasar N5.`,
      href: `/tata-bahasa/${chapter}`,
    };
  }

  return {
    title: "Uji pemahaman dengan Tes Tata Bahasa N5",
    description:
      "Seluruh baris Kana dan 25 bab Tata Bahasa telah tuntas. Pertajam akurasi lewat latihan campuran.",
    href: "/tes/tata-bahasa",
  };
}
