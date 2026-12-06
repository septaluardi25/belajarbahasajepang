import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  BookOpen,
} from "lucide-react";
import { Link, Navigate, useParams } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { GenkoGrid } from "../../../components/japanese/GenkoGrid";
import { Badge } from "../../../components/ui/badge";
import {
  type KanaExampleDto,
  type KanaScript,
  useKanaDetail,
} from "../api/kana.api";

function formatCodepoint(char: string, romaji: string): string {
  const cp = char.codePointAt(0);
  const hex = cp ? cp.toString(16).toUpperCase().padStart(4, "0") : "0000";
  return `U+${hex} [${romaji.toUpperCase()}]`;
}

export default function KanaDetailPage() {
  const { script: rawScript, char: rawChar } = useParams<{
    script: string;
    char: string;
  }>();

  const isValidScript = rawScript === "hiragana" || rawScript === "katakana";
  const script: KanaScript = isValidScript ? rawScript : "hiragana";
  const decodedChar = rawChar ? decodeURIComponent(rawChar) : null;

  const { data, isLoading, isError } = useKanaDetail(script, decodedChar);

  if (!isValidScript || !decodedChar) {
    return <Navigate to="/kana/hiragana" replace />;
  }

  if (isLoading) {
    return <LoadingState label="Memuat detail karakter Kana..." />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Karakter Kana tidak ditemukan untuk aksara {script}.
        </p>
        <Link
          to={`/kana/${script}`}
          className="inline-flex items-center gap-2 text-xs font-medium text-shu hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Tabel {script === "hiragana" ? "Hiragana" : "Katakana"}
        </Link>
      </div>
    );
  }

  const counterpartScript: KanaScript =
    script === "hiragana" ? "katakana" : "hiragana";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Breadcrumb Back Navigation */}
      <div className="flex items-center justify-between border-b border-hai pb-4">
        <Link
          to={`/kana/${script}`}
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi transition-colors hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>
            Kembali ke Peta{" "}
            {script === "hiragana" ? (
              <>
                Hiragana (<span lang="ja">平仮名</span>)
              </>
            ) : (
              <>
                Katakana (<span lang="ja">片仮名</span>)
              </>
            )}
          </span>
        </Link>
        <Badge variant="outline" className="uppercase">
          {data.category} • Baris {data.rowKey}
        </Badge>
      </div>

      {/* Main Character Card */}
      <div className="grid grid-cols-1 gap-6 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper md:grid-cols-12">
        {/* Left: 120px+ Character inside GenkoGrid */}
        <div className="flex flex-col items-center justify-center border-b border-hai pb-6 md:col-span-5 md:border-b-0 md:border-r md:pb-0 md:pr-6">
          <GenkoGrid
            character={data.char}
            strokeCountLabel={`Baris: ${data.rowKey.toUpperCase()}`}
            codepointLabel={formatCodepoint(data.char, data.romaji)}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <AudioButton
              text={data.char}
              label={`Dengarkan "${data.romaji}"`}
              size="md"
            />
          </div>
        </div>

        {/* Right: Phonetic Metadata & Counterpart Link */}
        <div className="flex flex-col justify-between space-y-5 md:col-span-7">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-shu">
              Lembar Karakter •{" "}
              <span lang="ja">{script === "hiragana" ? "平仮名" : "片仮名"}</span>
            </p>
            <div className="flex items-baseline gap-4">
              <h1 className="font-serif text-3xl font-bold text-sumi">
                Romaji Hepburn:{" "}
                <span className="font-mono text-shu">{data.romaji}</span>
              </h1>
            </div>
            <p className="text-xs text-nezumi">
              Baris fonetik:{" "}
              <strong className="text-sumi">{data.rowKey.toUpperCase()}</strong>{" "}
              • Kolom vokal:{" "}
              <strong className="text-sumi">{data.colKey.toUpperCase()}</strong>
            </p>
          </div>

          {/* Counterpart Script Link (あ ↔ ア) */}
          {data.counterpartChar ? (
            <div className="rounded-[4px] border border-hai bg-washi p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
                    Pasangan Aksara Lain
                  </span>
                  <p className="mt-0.5 text-xs text-sumi">
                    Bunyi <strong className="font-mono">{data.romaji}</strong>{" "}
                    dalam{" "}
                    {counterpartScript === "katakana" ? "Katakana" : "Hiragana"}:
                  </p>
                </div>

                <Link
                  to={`/kana/${counterpartScript}/${encodeURIComponent(
                    data.counterpartChar
                  )}`}
                  className="inline-flex items-center gap-2.5 rounded-[4px] border border-hai bg-kinari px-3.5 py-2 text-sm font-medium text-sumi shadow-paper transition-colors hover:border-shu hover:text-shu"
                >
                  <span lang="ja" className="font-serif text-lg">
                    {data.char}
                  </span>
                  <ArrowRightLeft className="h-4 w-4 text-shu" />
                  <span lang="ja" className="font-serif text-lg">
                    {data.counterpartChar}
                  </span>
                </Link>
              </div>
            </div>
          ) : null}

          {/* Confusion Note Card */}
          {data.confusionNote ? (
            <div className="rounded-[4px] border border-kincha/60 bg-washi p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-sumi">
                <AlertTriangle className="h-4 w-4 shrink-0 text-kincha" />
                <span>Catatan Huruf Mirip &amp; Pelafalan</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-sumi">
                {data.confusionNote}
              </p>
            </div>
          ) : (
            <div className="rounded-[4px] border border-hai bg-washi p-3.5 text-xs text-nezumi">
              Perhatikan keseimbangan proporsi goresan di keempat kuadran kotak{" "}
              <em>Genkō Yōshi</em> saat berlatih menulis karakter ini di kertas.
            </div>
          )}
        </div>
      </div>

      {/* Example Words Section */}
      <section className="rounded-[6px] border border-hai bg-kinari p-6">
        <div className="mb-4 flex items-center gap-2 border-b border-hai pb-3">
          <BookOpen className="h-4 w-4 text-shu" />
          <h2 className="font-serif text-lg font-bold text-sumi">
            Contoh Kosakata dengan「<span lang="ja">{data.char}</span>」
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.examples.map((ex: KanaExampleDto) => (
            <div
              key={ex.word}
              className="flex items-center justify-between rounded-[4px] border border-hai bg-washi p-4"
            >
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span
                    lang="ja"
                    className="font-serif text-xl font-medium text-sumi"
                  >
                    {ex.word}
                  </span>
                  <span className="font-mono text-xs text-nezumi">
                    {ex.romaji}
                  </span>
                </div>
                <p className="mt-1 text-sm text-sumi/90">{ex.meaningId}</p>
              </div>
              <AudioButton text={ex.word} label="Putar" size="sm" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
