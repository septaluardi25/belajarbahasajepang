import * as wanakana from "wanakana";

const VOWEL_TO_HIRAGANA: Record<string, string> = {
  a: "あ",
  i: "い",
  u: "う",
  e: "え",
  o: "お",
};

const O_COLUMN_HIRAGANA = new Set([
  "お",
  "こ",
  "ご",
  "そ",
  "ぞ",
  "と",
  "ど",
  "の",
  "ほ",
  "ぼ",
  "ぽ",
  "も",
  "よ",
  "ょ",
  "ろ",
  "を",
]);

/**
 * Mengubah tanda panjang Katakana (ー) menjadi vokal Hiragana yang sesuai
 * dengan suku kata sebelumnya (mis. こーひー -> こおひい).
 */
function expandChoonpu(hiraganaText: string): string {
  const chars = Array.from(hiraganaText);
  const result: string[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    if (ch === "ー" && result.length > 0) {
      const prevChar = result[result.length - 1]!;
      const prevRomaji = wanakana.toRomaji(prevChar);
      const lastVowel = prevRomaji.slice(-1).toLowerCase();
      const vowelKana = VOWEL_TO_HIRAGANA[lastVowel];
      if (vowelKana) {
        result.push(vowelKana);
        continue;
      }
    }
    result.push(ch);
  }

  return result.join("");
}

/**
 * Menyeragamkan vokal panjang kolom O (mis. こお dan こう -> こう)
 * serta menyamakan pasangan bunyi identik ぢ->じ dan づ->ず.
 */
function unifyPhoneticEquivalents(hiraganaText: string): string {
  const chars = Array.from(hiraganaText).map((ch) => {
    if (ch === "ぢ") return "じ";
    if (ch === "づ") return "ず";
    return ch;
  });

  for (let i = 1; i < chars.length; i++) {
    if (chars[i] === "お" && O_COLUMN_HIRAGANA.has(chars[i - 1]!)) {
      chars[i] = "う";
    }
  }

  return chars.join("");
}

/**
 * Mengonversi input romaji atau kana menjadi bentuk kanonik Hiragana
 * sesuai spesifikasi DEVELOPMENT_PLAN.md §3.3.A.
 */
export function normalizeToCanonicalHiragana(rawInput: string): string {
  // 1. trim(), ubah ke huruf kecil, hapus spasi dan tanda hubung (-)
  let cleaned = rawInput
    .trim()
    .toLowerCase()
    .replace(/[\s\-']/g, "");

  if (!cleaned) {
    return "";
  }

  // 2. Ubah makron vokal panjang: ā→aa, ī→ii, ū→uu, ē→ee, ō→ou
  cleaned = cleaned
    .replace(/ā/g, "aa")
    .replace(/ī/g, "ii")
    .replace(/ū/g, "uu")
    .replace(/ē/g, "ee")
    .replace(/ō/g, "ou");

  // 3. Sebelum konversi ke kana:
  //    - ubah m yang diikuti b, p, atau m menjadi n (shimbun -> shinbun)
  //    - seragamkan nn sebelum konsonan (selain y) atau akhir kata menjadi n tunggal
  //      karena wanakana.toHiragana (default IMEMode: false) sudah mengubah n tunggal
  //      sebelum konsonan/akhir kata menjadi ん (dan nn akan menjadi んん jika tidak diseragamkan)
  cleaned = cleaned
    .replace(/m(?=[bpm])/g, "n")
    .replace(/n+(?![aiueoy])/g, "n");

  // 4. Konversi ke hiragana menggunakan wanakana.toHiragana()
  const hiragana = wanakana.toHiragana(cleaned);

  // 5. Normalkan tanda ー menjadi vokal suku kata sebelumnya & samakan おう/おお
  const expanded = expandChoonpu(hiragana);
  return unifyPhoneticEquivalents(expanded);
}

/**
 * Memeriksa apakah jawaban ketik romaji/kana dari pengguna cocok dengan
 * kata target (kana atau romaji kunci).
 */
export function isRomajiAnswerCorrect(
  userInput: string,
  expectedKanaOrRomaji: string
): boolean {
  const normalizedUser = normalizeToCanonicalHiragana(userInput);
  const normalizedExpected = normalizeToCanonicalHiragana(expectedKanaOrRomaji);

  if (!normalizedUser || !normalizedExpected) {
    return false;
  }

  // Jika input masih menyisakan huruf latin yang tidak valid dalam silabari Jepang, tolak
  if (/[a-z]/i.test(normalizedUser)) {
    return false;
  }

  return normalizedUser === normalizedExpected;
}
