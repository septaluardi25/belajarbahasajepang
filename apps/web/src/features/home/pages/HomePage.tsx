import { Link } from "react-router";
import { GenkoGrid } from "../../../components/japanese/GenkoGrid";
import { useProgressStore } from "../../../stores/progress.store";
import { useQuizHistoryStore } from "../../../stores/quiz-history.store";
import { useSrsStore } from "../../../stores/srs.store";

interface LearningStage {
  number: string;
  title: string;
  description: string;
  duration: string;
  href: string;
  accent?: boolean;
}

const LEARNING_STAGES: readonly LearningStage[] = [
  {
    number: "01",
    title: "Pengenalan Kana",
    description:
      "46 huruf Hiragana & Katakana dasar lengkap dengan dakuten, handakuten, yōon, sokuon, audio pengucapan, dan catatan huruf mirip.",
    duration: "Pekan 1–2",
    href: "/kana/hiragana",
    accent: true,
  },
  {
    number: "02",
    title: "Tes Membaca Kata Gabungan",
    description:
      "Latihan membaca kata utuh berlevel 1–4 dalam sesi Hiragana, Katakana, atau Campuran keduanya sekaligus.",
    duration: "Evaluasi Bertahap",
    href: "/tes/kana",
  },
  {
    number: "03",
    title: "Tata Bahasa N5 & Diagram S-O-P",
    description:
      "Pola kalimat S-O-P vs S-P-O, partikel inti (は, が, を, に, で, へ), konjugasi verba, dan kata sifat i/na (Bab 1–25).",
    duration: "Pekan 3–6",
    href: "/tata-bahasa",
  },
  {
    number: "04",
    title: "Tes Tata Bahasa Terarah",
    description:
      "Empat tipe soal (pilih partikel, ubah bentuk kata, susun kalimat S-O-P, dan pilihan ganda) beserta rekomendasi bab.",
    duration: "≥ 15 Soal / Bab",
    href: "/tes/tata-bahasa",
  },
  {
    number: "05",
    title: "Kosakata, KanjiVG & Hafalan SRS",
    description:
      "106 Kanji N5 dengan animasi urutan goresan KanjiVG, konsep Onyomi/Kunyomi, dan pengulangan berkala SM-2.",
    duration: "Evaluasi Harian",
    href: "/kanji",
  },
];

export default function HomePage() {
  const completedKanaCount = useProgressStore((s) => s.completedKanaRows.length);
  const completedGrammarCount = useProgressStore(
    (s) => s.completedGrammarChapters.length,
  );
  const srsCardCount = useSrsStore((s) => Object.keys(s.cards).length);
  const quizCount = useQuizHistoryStore((s) => s.sessions.length);

  const hasProgress =
    completedKanaCount > 0 ||
    completedGrammarCount > 0 ||
    srsCardCount > 0 ||
    quizCount > 0;

  return (
    <div className="w-full">
      {/* Hero Section: Asymmetric Split Editorial (Stitch: Beranda Editorial) */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <span
                className="inline-block rounded-[2px] border border-hai bg-kinari px-2.5 py-0.5 font-serif-jp text-lg font-semibold tracking-wider text-shu"
                lang="ja"
              >
                第 1 課
              </span>
              <span className="text-xs font-medium uppercase tracking-widest text-nezumi">
                Kurikulum Renshū-chō · Edisi JLPT N5
              </span>
            </div>

            <h1 className="font-serif-jp text-3xl leading-tight font-semibold tracking-tight text-sumi sm:text-5xl">
              Belajar Bahasa Jepang dengan Kejernihan Kertas &amp; Tinta
            </h1>

            <p className="mt-4 max-w-[620px] text-lg leading-relaxed text-nezumi">
              46 huruf hiragana · ±2 minggu · tanpa distraksi visual. Metodologi
              terstruktur berakar pada buku latihan klasik (
              <em>genkō yōshi</em>), memadukan urutan goresan, diagram tata
              bahasa S-O-P, dan pengulangan berkala.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to={hasProgress ? "/dasbor" : "/kana/hiragana"}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-sumi bg-sumi px-6 py-2.5 text-sm font-medium text-washi no-underline transition-transform hover:bg-black active:translate-y-[1px]"
              >
                {hasProgress ? (
                  "Lanjutkan di Dasbor Belajar"
                ) : (
                  <>
                    Mulai Belajar (<span lang="ja">あ</span>)
                  </>
                )}
              </Link>
              <Link
                to="/tata-bahasa"
                className="inline-flex min-h-[44px] items-center justify-center px-3 py-2.5 text-sm font-medium text-sumi underline decoration-shu underline-offset-8 hover:text-shu"
              >
                Jelajahi Kurikulum N5
              </Link>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 rounded-[6px] border border-hai bg-surface-container p-4">
            <div>
              <span className="block font-serif-jp text-xl font-semibold text-sumi tabular-nums">
                46 × 2
              </span>
              <span className="block text-xs text-nezumi">
                Karakter Dasar Kana
              </span>
            </div>
            <div>
              <span className="block font-serif-jp text-xl font-semibold text-sumi tabular-nums">
                14 Hari
              </span>
              <span className="block text-xs text-nezumi">
                Target Penguasaan Kana
              </span>
            </div>
            <div>
              <span className="block font-serif-jp text-xl font-semibold text-shu tabular-nums">
                0% Slop
              </span>
              <span className="block text-xs text-nezumi">
                Fokus Murni Teks
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center lg:col-span-5 lg:items-end">
          <GenkoGrid
            character="あ"
            strokeCountLabel="Goresan: 3 Langkah"
            codepointLabel="U+3042 [A]"
          />
        </div>
      </section>

      <div className="my-10 h-px w-full bg-hai" />

      {/* Editorial Philosophy / S-O-P Diagram Breakdown */}
      <section className="mb-10">
        <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-baseline">
          <div>
            <span className="block text-xs font-medium uppercase tracking-wider text-shu">
              Metode Diagram Sintaksis
            </span>
            <h2 className="mt-1 font-serif-jp text-2xl font-semibold text-sumi">
              Membaca Struktur S-O-P, Bukan Sekadar Menghafal
            </h2>
          </div>
          <p className="max-w-sm text-sm text-nezumi">
            Setiap kalimat diurai secara anatomis berdasarkan fungsi gramatikal:
            Subjek (S), Objek (O), dan Predikat (P).
          </p>
        </div>

        <div className="rounded-[6px] border border-hai bg-kinari p-6">
          <div className="mb-4 text-xs font-medium uppercase tracking-wider text-nezumi">
            Contoh Konstruksi · Partikel <span lang="ja">は</span> (WA) &amp;{" "}
            <span lang="ja">を</span> (WO)
          </div>

          <div className="flex flex-wrap items-end gap-6 pb-4">
            <div className="flex flex-col items-center">
              <span className="mb-1 text-xs font-bold tracking-widest text-shu">
                SUBJEK [S]
              </span>
              <div className="border-b-2 border-shu bg-surface-container px-4 py-1.5 text-center">
                <span
                  className="block font-serif-jp text-2xl text-sumi"
                  lang="ja"
                >
                  わたしは
                </span>
                <span className="block text-[11px] text-nezumi">
                  watashi wa
                </span>
              </div>
              <span className="mt-2 text-xs text-nezumi">Saya</span>
            </div>

            <span className="pb-6 text-2xl font-light text-hai">+</span>

            <div className="flex flex-col items-center">
              <span className="mb-1 text-xs font-bold tracking-widest text-matcha">
                OBJEK [O]
              </span>
              <div className="border-b-2 border-matcha bg-surface-container px-4 py-1.5 text-center">
                <span
                  className="block font-serif-jp text-2xl text-sumi"
                  lang="ja"
                >
                  にほんごを
                </span>
                <span className="block text-[11px] text-nezumi">
                  nihongo wo
                </span>
              </div>
              <span className="mt-2 text-xs text-nezumi">bahasa Jepang</span>
            </div>

            <span className="pb-6 text-2xl font-light text-hai">+</span>

            <div className="flex flex-col items-center">
              <span className="mb-1 rounded-[2px] border border-kincha bg-kincha/15 px-1.5 py-0.5 text-xs font-bold tracking-widest text-sumi">
                PREDIKAT [P]
              </span>
              <div className="border-b-2 border-kincha bg-surface-container px-4 py-1.5 text-center">
                <span
                  className="block font-serif-jp text-2xl text-sumi"
                  lang="ja"
                >
                  べんきょうします
                </span>
                <span className="block text-[11px] text-nezumi">
                  benkyō shimasu
                </span>
              </div>
              <span className="mt-2 text-xs text-nezumi">mempelajari.</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-hai bg-washi p-3">
            <p className="m-0 text-base italic text-sumi">
              Terjemahan Indonesia (S-P-O): “Saya mempelajari bahasa Jepang.”
            </p>
            <span className="text-xs font-semibold text-matcha">
              Gramatika Standar Jepang: S – O – P
            </span>
          </div>
        </div>
      </section>

      <div className="my-10 h-px w-full bg-hai" />

      {/* 5-Stage Numbered Learning Roadmap */}
      <section className="mb-10">
        <div className="mb-6">
          <span className="block text-xs font-medium uppercase tracking-wider text-shu">
            Jalur Belajar
          </span>
          <h2 className="mt-1 font-serif-jp text-3xl font-semibold text-sumi">
            5 Tahapan Penguasaan N5
          </h2>
          <p className="mt-1 text-base text-nezumi">
            Rangkaian kurikulum modular yang dirancang untuk pembelajaran
            disiplin harian.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          {LEARNING_STAGES.map((stage) => (
            <Link
              key={stage.number}
              to={stage.href}
              className="flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 no-underline transition-colors hover:border-sumi hover:bg-surface-container"
            >
              <div>
                <span
                  className={`mb-2 block font-serif-jp text-2xl font-semibold tabular-nums ${
                    stage.accent ? "text-shu" : "text-sumi"
                  }`}
                >
                  {stage.number}
                </span>
                <h3 className="mb-1.5 font-serif-jp text-lg leading-snug font-semibold text-sumi">
                  {stage.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-nezumi">
                  {stage.description}
                </p>
              </div>
              <div className="mt-4 border-t border-hai pt-2 text-xs font-semibold text-sumi">
                {stage.duration}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="my-10 h-px w-full bg-hai" />

      {/* Editorial Callout Quote */}
      <section className="flex flex-col items-start justify-between gap-6 rounded-[6px] border border-hai bg-kinari p-6 md:flex-row md:items-center lg:p-8">
        <div className="max-w-xl">
          <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-nezumi">
            Komitmen Tanpa Distraksi
          </span>
          <blockquote className="m-0 font-serif-jp text-xl leading-relaxed italic text-sumi">
            “Seperti menulis di atas kertas washi baru: setiap goresan kuas
            membutuhkan konsentrasi murni, bukan animasi gemerlap.”
          </blockquote>
          <span className="mt-2 block text-sm text-nezumi" lang="ja">
            — Pedoman Metodologi Belajar Samido (紙道)
          </span>
        </div>

        <Link
          to="/kana/hiragana"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-sumi bg-sumi px-6 py-2.5 text-sm font-medium text-washi no-underline hover:bg-black"
        >
          Mulai Tahap 01
        </Link>
      </section>
    </div>
  );
}
