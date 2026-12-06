import { ArrowLeft, BookOpen, HelpCircle, Lightbulb } from "lucide-react";
import { Link, Navigate, useParams } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { KanjiStrokeViewer } from "../../../components/japanese/KanjiStrokeViewer";
import { Badge } from "../../../components/ui/badge";
import { useKanjiDetail } from "../../srs/api/vocab-kanji-srs.api";

const READING_TYPE_META: Record<
  string,
  { label: string; variant: "shu" | "matcha" | "kincha" }
> = {
  on: { label: "Onyomi (音)", variant: "shu" },
  kun: { label: "Kunyomi (訓)", variant: "matcha" },
  special: { label: "Khusus", variant: "kincha" },
};

export default function KanjiDetailPage() {
  const { char: rawChar } = useParams<{ char: string }>();
  const decodedChar = rawChar ? decodeURIComponent(rawChar) : null;

  const { data, isLoading, isError } = useKanjiDetail(decodedChar);

  if (!decodedChar) {
    return <Navigate to="/kanji" replace />;
  }

  if (isLoading) {
    return <LoadingState label={`Memuat detail Kanji ${decodedChar}...`} />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Karakter kanji tidak ditemukan dalam katalog N5.
        </p>
        <Link
          to="/kanji"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-shu hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Katalog Kanji N5
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Breadcrumb & Concept Guide Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hai pb-4">
        <Link
          to="/kanji"
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Katalog Kanji N5</span>
        </Link>

        <Link
          to="/kanji/onyomi-kunyomi"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-shu hover:underline"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Apa itu Onyomi & Kunyomi?</span>
        </Link>
      </div>

      {/* Main Kanji Card with KanjiStrokeViewer */}
      <div className="grid grid-cols-1 gap-8 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper md:grid-cols-12 sm:p-8">
        {/* Left: Interactive KanjiVG Stroke Order Animation */}
        <div className="flex flex-col items-center justify-center border-b border-hai pb-6 md:col-span-5 md:border-b-0 md:border-r md:pb-0 md:pr-6">
          <KanjiStrokeViewer
            kanjivgFile={data.kanjivgFile}
            character={data.character}
            strokeCount={data.strokeCount}
          />
        </div>

        {/* Right: Readings & Meaning */}
        <div className="flex flex-col justify-between space-y-6 md:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="shu">JLPT N5</Badge>
              <Badge variant="outline" className="uppercase">
                Kelompok: {data.groupKey.replace("_", " ")}
              </Badge>
              <span className="font-mono text-xs text-nezumi">
                {data.strokeCount} Goresan
              </span>
            </div>

            <h1 className="font-serif text-3xl font-bold text-sumi">
              <span lang="ja" className="mr-3 text-4xl text-shu">
                {data.character}
              </span>
              {data.meaningId}
            </h1>
          </div>

          {/* Onyomi & Kunyomi Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[6px] border border-hai bg-washi p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-shu">
                  Onyomi (<span lang="ja">音読み</span>)
                </span>
                <span className="text-[10px] text-nezumi">Katakana</span>
              </div>
              <p className="mt-1 text-[11px] text-nezumi">
                Bacaan asal Tionghoa (kata majemuk)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.onyomi.length > 0 ? (
                  data.onyomi.map((on) => (
                    <span
                      key={on}
                      lang="ja"
                      className="rounded-[4px] border border-shu/40 bg-kinari px-2.5 py-1 font-serif text-base font-bold text-sumi"
                    >
                      {on}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-nezumi">—</span>
                )}
              </div>
            </div>

            <div className="rounded-[6px] border border-hai bg-washi p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-matcha">
                  Kunyomi (<span lang="ja">訓読み</span>)
                </span>
                <span className="text-[10px] text-nezumi">Hiragana</span>
              </div>
              <p className="mt-1 text-[11px] text-nezumi">
                Bacaan asli Jepang (titik = batas okurigana)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.kunyomi.length > 0 ? (
                  data.kunyomi.map((kun) => (
                    <span
                      key={kun}
                      lang="ja"
                      className="rounded-[4px] border border-matcha/40 bg-kinari px-2.5 py-1 font-serif text-base font-bold text-sumi"
                    >
                      {kun}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-nezumi">—</span>
                )}
              </div>
            </div>
          </div>

          {data.mnemonicId ? (
            <div className="rounded-[6px] border border-kincha/60 bg-washi p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sumi">
                <Lightbulb className="h-4 w-4 shrink-0 text-kincha" />
                <span>Cara Mengingat Bentuk Kanji</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-sumi/90 sm:text-sm">
                {data.mnemonicId}
              </p>
            </div>
          ) : null}

          <div className="rounded-[4px] border border-hai bg-washi p-3.5 text-xs text-nezumi">
            Ingin memahami kapan memakai Onyomi dan kapan memakai Kunyomi?{" "}
            <Link
              to="/kanji/onyomi-kunyomi"
              className="font-semibold text-shu hover:underline"
            >
              Baca penjelasan lengkap Onyomi & Kunyomi →
            </Link>
          </div>
        </div>
      </div>

      {/* Example Words Section */}
      <section className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
        <div className="mb-4 flex items-center gap-2 border-b border-hai pb-3">
          <BookOpen className="h-4 w-4 text-shu" />
          <h2 className="font-serif text-lg font-bold text-sumi">
            Contoh Kosakata dengan Kanji「<span lang="ja">{data.character}</span>」
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.examples.map((ex, idx) => {
            const meta = READING_TYPE_META[ex.readingType] ?? {
              label: ex.readingType,
              variant: "kincha" as const,
            };
            return (
              <div
                key={`${ex.word}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-[4px] border border-hai bg-washi p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      lang="ja"
                      className="font-serif text-xl font-bold text-sumi"
                    >
                      {ex.word}
                    </span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                  <p className="text-xs text-nezumi">
                    <span lang="ja" className="font-serif text-sm text-sumi">
                      {ex.reading}
                    </span>{" "}
                    <span className="font-mono">({ex.romaji})</span>
                  </p>
                  <p className="text-sm font-medium text-sumi">{ex.meaningId}</p>
                </div>

                <AudioButton text={ex.reading} size="sm" />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
