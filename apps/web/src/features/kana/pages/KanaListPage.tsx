import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Check,
  Sparkles,
} from "lucide-react";
import * as React from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { GenkoGrid } from "../../../components/japanese/GenkoGrid";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import {
  type KanaExampleDto,
  type KanaListItem,
  type KanaScript,
  useKanaDetail,
  useKanaList,
  useToggleKanaRow,
} from "../api/kana.api";

const VOWEL_COLS = ["a", "i", "u", "e", "o"] as const;
const YOON_COLS = ["a", "u", "o"] as const;

interface RowMeta {
  key: string;
  label: string;
  jpLabel: string;
}

const GOJUON_ROWS: RowMeta[] = [
  { key: "a", label: "Baris A", jpLabel: "あ行" },
  { key: "ka", label: "Baris KA", jpLabel: "か行" },
  { key: "sa", label: "Baris SA", jpLabel: "さ行" },
  { key: "ta", label: "Baris TA", jpLabel: "た行" },
  { key: "na", label: "Baris NA", jpLabel: "な行" },
  { key: "ha", label: "Baris HA", jpLabel: "は行" },
  { key: "ma", label: "Baris MA", jpLabel: "ま行" },
  { key: "ya", label: "Baris YA", jpLabel: "や行" },
  { key: "ra", label: "Baris RA", jpLabel: "ら行" },
  { key: "wa", label: "Baris WA", jpLabel: "わ行" },
  { key: "n", label: "Baris N", jpLabel: "ん" },
];

const DAKUTEN_ROWS: RowMeta[] = [
  { key: "ga", label: "Baris GA", jpLabel: "が行" },
  { key: "za", label: "Baris ZA", jpLabel: "ざ行" },
  { key: "da", label: "Baris DA", jpLabel: "だ行" },
  { key: "ba", label: "Baris BA", jpLabel: "ば行" },
];

const HANDAKUTEN_ROWS: RowMeta[] = [
  { key: "pa", label: "Baris PA", jpLabel: "ぱ行" },
];

const YOON_ROWS: RowMeta[] = [
  { key: "kya", label: "KYA", jpLabel: "きゃ行" },
  { key: "sha", label: "SHA", jpLabel: "しゃ行" },
  { key: "cha", label: "CHA", jpLabel: "ちゃ行" },
  { key: "nya", label: "NYA", jpLabel: "にゃ行" },
  { key: "hya", label: "HYA", jpLabel: "ひゃ行" },
  { key: "mya", label: "MYA", jpLabel: "みゃ行" },
  { key: "rya", label: "RYA", jpLabel: "りゃ行" },
  { key: "gya", label: "GYA", jpLabel: "ぎゃ行" },
  { key: "ja", label: "JA", jpLabel: "じゃ行" },
  { key: "bya", label: "BYA", jpLabel: "びゃ行" },
  { key: "pya", label: "PYA", jpLabel: "ぴゃ行" },
];

function formatCodepoint(char: string, romaji: string): string {
  const cp = char.codePointAt(0);
  const hex = cp ? cp.toString(16).toUpperCase().padStart(4, "0") : "0000";
  return `U+${hex} [${romaji.toUpperCase()}]`;
}

export default function KanaListPage() {
  const { script: rawScript } = useParams<{ script: string }>();
  const navigate = useNavigate();

  const isValidScript = rawScript === "hiragana" || rawScript === "katakana";
  const script: KanaScript = isValidScript ? rawScript : "hiragana";

  const { data, isLoading, isError } = useKanaList(script);
  const toggleRowMutation = useToggleKanaRow(script);

  const [selectedChar, setSelectedChar] = React.useState<string | null>(null);

  const activeChar =
    selectedChar &&
    data?.items.some((item: KanaListItem) => item.char === selectedChar)
      ? selectedChar
      : (data?.items[0]?.char ?? null);

  const detailQuery = useKanaDetail(script, activeChar);

  if (!isValidScript) {
    return <Navigate to="/kana/hiragana" replace />;
  }

  const completedSet = new Set(data?.completedRows ?? []);
  const completedGojuonCount = GOJUON_ROWS.filter((r) =>
    completedSet.has(r.key)
  ).length;
  const progressPercent = Math.round(
    (completedGojuonCount / GOJUON_ROWS.length) * 100
  );

  const items = data?.items ?? [];

  const byCategoryAndRowCol = (
    category: string,
    rowKey: string,
    colKey: string
  ): KanaListItem | undefined =>
    items.find(
      (i: KanaListItem) =>
        i.category === category && i.rowKey === rowKey && i.colKey === colKey
    );

  const sokuonItems = items.filter(
    (i: KanaListItem) => i.category === "sokuon"
  );
  const longItems = items.filter(
    (i: KanaListItem) => i.category === "long"
  );
  const counterpartScript: KanaScript =
    script === "hiragana" ? "katakana" : "hiragana";

  const handleToggleRow = (rowKey: string) => {
    const currentlyCompleted = completedSet.has(rowKey);
    toggleRowMutation.mutate({
      rowKey,
      completed: !currentlyCompleted,
    });
  };

  const renderFiveColRow = (row: RowMeta, category: string) => {
    const isCompleted = completedSet.has(row.key);

    return (
      <div
        key={`${category}-${row.key}`}
        className={cn(
          "rounded-[6px] border p-3 transition-colors sm:p-4",
          isCompleted ? "border-matcha/50 bg-kinari" : "border-hai bg-kinari"
        )}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-2.5">
          <div className="flex items-center gap-2">
            <span
              lang="ja"
              className="rounded-[4px] border border-hai bg-washi px-2 py-0.5 font-serif text-sm font-semibold text-sumi"
            >
              {row.jpLabel}
            </span>
            <span className="text-xs font-semibold uppercase tracking-widest text-nezumi">
              {row.label}
            </span>
            {isCompleted ? (
              <Badge variant="matcha" className="gap-1">
                <Check className="h-3 w-3" /> Selesai
              </Badge>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => handleToggleRow(row.key)}
            disabled={toggleRowMutation.isPending}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors",
              isCompleted
                ? "border-matcha bg-matcha/10 text-matcha hover:bg-matcha/20"
                : "border-hai bg-washi text-sumi hover:border-shu hover:text-shu"
            )}
          >
            <Check className="h-3.5 w-3.5" />
            {isCompleted ? "Baris selesai" : "Tandai baris selesai"}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {VOWEL_COLS.map((col) => {
            const item = byCategoryAndRowCol(category, row.key, col);
            if (!item) {
              return (
                <div
                  key={col}
                  aria-hidden="true"
                  className="flex aspect-square items-center justify-center rounded-[4px] border border-dashed border-hai/60 bg-washi/40 text-xs text-hai"
                >
                  —
                </div>
              );
            }

            const isSelected = activeChar === item.char;
            return (
              <button
                key={item.char}
                type="button"
                onClick={() => setSelectedChar(item.char)}
                onDoubleClick={() =>
                  void navigate(
                    `/kana/${script}/${encodeURIComponent(item.char)}`
                  )
                }
                className={cn(
                  "group relative flex aspect-square flex-col items-center justify-center rounded-[4px] border transition-all focus-visible:outline-2 focus-visible:outline-shu",
                  isSelected
                    ? "border-2 border-shu bg-kinari shadow-paper"
                    : "border-hai bg-washi/60 hover:border-sumi hover:bg-kinari"
                )}
              >
                {/* Genko yoshi subtle quadrant crosshairs */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2"
                >
                  <div className="border-b border-r border-dashed border-hai/50" />
                  <div className="border-b border-dashed border-hai/50" />
                  <div className="border-r border-dashed border-hai/50" />
                  <div />
                </div>

                {item.hasConfusionNote ? (
                  <span
                    title="Memiliki catatan huruf mirip"
                    className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-kincha"
                  />
                ) : null}

                <span
                  lang="ja"
                  className={cn(
                    "relative z-10 font-serif text-2xl font-medium leading-none sm:text-3xl",
                    isSelected ? "text-shu" : "text-sumi group-hover:text-shu"
                  )}
                >
                  {item.char}
                </span>
                <span className="relative z-10 mt-1.5 font-mono text-[11px] font-medium text-nezumi">
                  {item.romaji}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Top Mastery & Context Bar (Stitch Header) */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Inventaris Fonetik • <span lang="ja">五十音図</span>
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Peta 50 Bunyi (Gojūon) & Turunannya
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Klik kotak aksara untuk memeriksa detail pelafalan, catatan kemiripan,
            dan contoh kata di panel kanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-[6px] border border-hai bg-kinari px-4 py-3">
          <div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-nezumi">Progres Baris Gojūon</span>
              <span className="font-mono font-semibold text-sumi">
                {completedGojuonCount} / {GOJUON_ROWS.length} Baris ({progressPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-48 overflow-hidden rounded-[2px] bg-washi">
              <div
                className="h-full bg-shu transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <HankoStamp character={script === "hiragana" ? "あ" : "ア"} />
        </div>
      </header>

      {/* Tabs Hiragana / Katakana & Quick Quiz CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Pilih sistem aksara Kana"
          className="inline-flex rounded-[6px] border border-hai bg-kinari p-1"
        >
          <Link
            to="/kana/hiragana"
            role="tab"
            aria-selected={script === "hiragana"}
            className={cn(
              "flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-medium transition-colors",
              script === "hiragana"
                ? "bg-shu text-kinari"
                : "text-sumi hover:bg-washi"
            )}
          >
            <span lang="ja" className="font-serif text-base">
              あ
            </span>
            <span>Hiragana (平仮名)</span>
          </Link>
          <Link
            to="/kana/katakana"
            role="tab"
            aria-selected={script === "katakana"}
            className={cn(
              "flex items-center gap-2 rounded-[4px] px-4 py-2 text-sm font-medium transition-colors",
              script === "katakana"
                ? "bg-shu text-kinari"
                : "text-sumi hover:bg-washi"
            )}
          >
            <span lang="ja" className="font-serif text-base">
              ア
            </span>
            <span>Katakana (片仮名)</span>
          </Link>
        </div>

        <Link to="/tes/kana">
          <Button variant="secondary" size="sm" className="gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-shu" />
            Uji Hafalan di Tes Kana
          </Button>
        </Link>
      </div>

      {/* Main Split Workspace: Left Chart + Right Inspector Drawer */}
      {isLoading ? (
        <LoadingState label="Memuat peta aksara Kana..." />
      ) : isError || !data ? (
        <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
          Gagal memuat daftar aksara Kana. Muat ulang halaman untuk mencoba lagi.
        </div>
      ) : (
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left/Center Chart Sections */}
        <div className="space-y-8 xl:col-span-8">
          {/* Section 1: Gojūon (46 huruf dasar) */}
          <section aria-labelledby="section-gojuon" className="space-y-4">
            <div className="flex items-center justify-between border-b border-hai pb-2">
              <div>
                <h2
                  id="section-gojuon"
                  className="font-serif text-lg font-bold text-sumi"
                >
                  1. Gojūon Dasar (<span lang="ja">五十音</span> — 46 Huruf)
                </h2>
                <p className="text-xs text-nezumi">
                  5 kolom vokal (a • i • u • e • o) untuk baris{" "}
                  <span lang="ja">あ–わ + ん</span>
                </p>
              </div>
              <div className="hidden grid-cols-5 gap-4 pr-3 font-mono text-xs font-bold uppercase text-nezumi sm:grid">
                <span>A</span>
                <span>I</span>
                <span>U</span>
                <span>E</span>
                <span>O</span>
              </div>
            </div>

            <div className="space-y-3">
              {GOJUON_ROWS.map((row) => renderFiveColRow(row, "gojuon"))}
            </div>
          </section>

          {/* Section 2: Dakuten (20 huruf) */}
          <section aria-labelledby="section-dakuten" className="space-y-4">
            <div className="border-b border-hai pb-2">
              <h2
                id="section-dakuten"
                className="font-serif text-lg font-bold text-sumi"
              >
                2. Dakuten / Tenten (<span lang="ja">濁音</span> — Bunyi Bersuara{" "}
                <span lang="ja">゛</span>)
              </h2>
              <p className="text-xs text-nezumi">
                Tanda dua titik (<span lang="ja">゛</span>) mengubah bunyi k→g,
                s→z, t→d, dan h→b.
              </p>
            </div>
            <div className="space-y-3">
              {DAKUTEN_ROWS.map((row) => renderFiveColRow(row, "dakuten"))}
            </div>
          </section>

          {/* Section 3: Handakuten (5 huruf) */}
          <section aria-labelledby="section-handakuten" className="space-y-4">
            <div className="border-b border-hai pb-2">
              <h2
                id="section-handakuten"
                className="font-serif text-lg font-bold text-sumi"
              >
                3. Handakuten / Maru (<span lang="ja">半濁音</span> — Bunyi P{" "}
                <span lang="ja">゜</span>)
              </h2>
              <p className="text-xs text-nezumi">
                Lingkaran kecil (<span lang="ja">゜</span>) pada baris ha
                mengubah bunyi h→p.
              </p>
            </div>
            <div className="space-y-3">
              {HANDAKUTEN_ROWS.map((row) => renderFiveColRow(row, "handakuten"))}
            </div>
          </section>

          {/* Section 4: Yōon (33 kombinasi) */}
          <section aria-labelledby="section-yoon" className="space-y-4">
            <div className="border-b border-hai pb-2">
              <h2
                id="section-yoon"
                className="font-serif text-lg font-bold text-sumi"
              >
                4. Yōon (<span lang="ja">拗音</span> — Gabungan{" "}
                <span lang="ja">や・ゆ・よ</span> Kecil)
              </h2>
              <p className="text-xs text-nezumi">
                Konsonan vokal -i yang digabung dengan{" "}
                <span lang="ja">ゃ/ゅ/ょ</span> kecil menjadi satu ketukan suku
                kata.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {YOON_ROWS.map((row) => (
                <div
                  key={row.key}
                  className="rounded-[6px] border border-hai bg-kinari p-3"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-hai pb-1.5">
                    <span
                      lang="ja"
                      className="font-serif text-xs font-semibold text-sumi"
                    >
                      {row.jpLabel}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-nezumi">
                      {row.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {YOON_COLS.map((col) => {
                      const item = byCategoryAndRowCol("yoon", row.key, col);
                      if (!item) return null;
                      const isSelected = activeChar === item.char;
                      return (
                        <button
                          key={item.char}
                          type="button"
                          onClick={() => setSelectedChar(item.char)}
                          className={cn(
                            "flex flex-col items-center justify-center rounded-[4px] border py-2.5 transition-all",
                            isSelected
                              ? "border-2 border-shu bg-kinari shadow-paper"
                              : "border-hai bg-washi/60 hover:border-sumi hover:bg-kinari"
                          )}
                        >
                          <span
                            lang="ja"
                            className={cn(
                              "font-serif text-xl font-medium",
                              isSelected ? "text-shu" : "text-sumi"
                            )}
                          >
                            {item.char}
                          </span>
                          <span className="mt-1 font-mono text-[11px] text-nezumi">
                            {item.romaji}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Sokuon & Tanda Vokal Panjang (ー) */}
          <section aria-labelledby="section-special" className="space-y-4">
            <div className="border-b border-hai pb-2">
              <h2
                id="section-special"
                className="font-serif text-lg font-bold text-sumi"
              >
                5. Sokuon (<span lang="ja">促音 っ/ッ</span>) &amp; Tanda Vokal
                Panjang (<span lang="ja">長音符 ー</span>)
              </h2>
              <p className="text-xs text-nezumi">
                Penanda konsonan ganda (jeda 1 ketukan) dan perpanjangan vokal
                Katakana.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[...sokuonItems, ...longItems].map((item: KanaListItem) => {
                const isSelected = activeChar === item.char;
                return (
                  <button
                    key={item.char}
                    type="button"
                    onClick={() => setSelectedChar(item.char)}
                    className={cn(
                      "flex items-center justify-between rounded-[6px] border p-4 text-left transition-all",
                      isSelected
                        ? "border-2 border-shu bg-kinari shadow-paper"
                        : "border-hai bg-kinari hover:border-sumi"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-hai bg-washi">
                        <span lang="ja" className="font-serif text-2xl text-sumi">
                          {item.char}
                        </span>
                      </div>
                      <div>
                        <p className="font-serif text-sm font-bold text-sumi">
                          {item.category === "sokuon"
                            ? "Sokuon (Konsonan Ganda)"
                            : "Chōonpu (Vokal Panjang ー)"}
                        </p>
                        <p className="font-mono text-xs text-nezumi">
                          {item.romaji}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">{item.category}</Badge>
                  </button>
                );
              })}
            </div>

            {/* Panduan Aturan Baca Vokal Panjang & Ketukan Khusus (EXP-04) */}
            <div className="space-y-3 rounded-[6px] border border-hai bg-kinari p-4 sm:p-5">
              <h3 className="font-serif text-sm font-bold text-sumi">
                Aturan Baca Vokal Panjang &amp; Mengapa Ketukan (Mora) Penting
              </h3>
              <div className="grid grid-cols-1 gap-3 text-xs leading-relaxed text-sumi/90 sm:grid-cols-2">
                <div className="rounded-[4px] border border-hai bg-washi p-3.5">
                  <p className="font-semibold text-shu">
                    Vokal Panjang Hiragana
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    <li>
                      Kolom <strong lang="ja">あ・い・う</strong> diperpanjang
                      dengan vokal sama (<span lang="ja">おかあさん</span>,{" "}
                      <span lang="ja">おにいさん</span>,{" "}
                      <span lang="ja">くうき</span>).
                    </li>
                    <li>
                      Kolom <strong lang="ja">え</strong> umumnya ditambah{" "}
                      <strong lang="ja">い</strong> (<span lang="ja">せんせい</span>{" "}
                      dibaca <em>sensē</em>).
                    </li>
                    <li>
                      Kolom <strong lang="ja">お</strong> umumnya ditambah{" "}
                      <strong lang="ja">う</strong> (<span lang="ja">ありがとう</span>{" "}
                      dibaca <em>arigatō</em>; beberapa kata memakai{" "}
                      <span lang="ja">お</span> seperti{" "}
                      <span lang="ja">おおきい</span>).
                    </li>
                  </ul>
                </div>

                <div className="rounded-[4px] border border-hai bg-washi p-3.5">
                  <p className="font-semibold text-matcha">
                    Vokal Panjang Katakana &amp; Beda Arti
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    <li>
                      Katakana selalu memperpanjang vokal dengan tanda{" "}
                      <strong lang="ja">ー</strong> (<span lang="ja">コーヒー</span>{" "}
                      = kopi, <span lang="ja">ケーキ</span> = kue).
                    </li>
                    <li>
                      Panjang-pendek vokal mengubah arti:{" "}
                      <span lang="ja" className="font-serif font-semibold">
                        おばさん
                      </span>{" "}
                      (bibi) vs{" "}
                      <span lang="ja" className="font-serif font-semibold">
                        おばあさん
                      </span>{" "}
                      (nenek).
                    </li>
                    <li>
                      Jeda <strong lang="ja">っ</strong> juga mengubah arti:{" "}
                      <span lang="ja" className="font-serif font-semibold">
                        きて
                      </span>{" "}
                      (datanglah) vs{" "}
                      <span lang="ja" className="font-serif font-semibold">
                        きって
                      </span>{" "}
                      (perangko).
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Detail Inspector Drawer */}
        <aside className="xl:sticky xl:top-6 xl:col-span-4">
          <div className="rounded-[6px] border border-hai bg-kinari p-5 shadow-paper">
            {detailQuery.isLoading ? (
              <LoadingState label="Memuat detail karakter..." />
            ) : detailQuery.data ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-hai pb-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-nezumi">
                      Inspektur Karakter
                    </span>
                    <h3 className="font-serif text-lg font-bold text-sumi">
                      Romaji:{" "}
                      <span className="font-mono text-shu">
                        {detailQuery.data.romaji}
                      </span>
                    </h3>
                  </div>
                  <AudioButton
                    text={detailQuery.data.char}
                    label="Suara"
                    size="sm"
                  />
                </div>

                {/* Large Character inside GenkoGrid */}
                <div className="flex flex-col items-center justify-center py-2">
                  <GenkoGrid
                    character={detailQuery.data.char}
                    strokeCountLabel={`Baris: ${detailQuery.data.rowKey.toUpperCase()}`}
                    codepointLabel={formatCodepoint(
                      detailQuery.data.char,
                      detailQuery.data.romaji
                    )}
                  />

                  {detailQuery.data.counterpartChar ? (
                    <Link
                      to={`/kana/${counterpartScript}/${encodeURIComponent(
                        detailQuery.data.counterpartChar
                      )}`}
                      className="mt-3 inline-flex items-center gap-2 rounded-[4px] border border-hai bg-washi px-3 py-1.5 text-xs font-medium text-sumi transition-colors hover:border-shu hover:text-shu"
                    >
                      <span lang="ja" className="font-serif text-sm">
                        {detailQuery.data.char}
                      </span>
                      <ArrowRightLeft className="h-3.5 w-3.5 text-nezumi" />
                      <span lang="ja" className="font-serif text-sm">
                        {detailQuery.data.counterpartChar}
                      </span>
                      <span className="text-nezumi">
                        ({counterpartScript === "katakana" ? "Katakana" : "Hiragana"})
                      </span>
                    </Link>
                  ) : null}
                </div>

                {/* Confusion Note if present */}
                {detailQuery.data.confusionNote ? (
                  <div className="rounded-[4px] border border-kincha/50 bg-washi p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-sumi">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-kincha" />
                      <span>Catatan Huruf Mirip &amp; Pelafalan</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-sumi">
                      {detailQuery.data.confusionNote}
                    </p>
                  </div>
                ) : null}

                {/* Example Words */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-nezumi">
                    Contoh Kata ({detailQuery.data.examples.length})
                  </h4>
                  <div className="divide-y divide-hai rounded-[4px] border border-hai bg-washi">
                    {detailQuery.data.examples.map((ex: KanaExampleDto) => (
                      <div
                        key={ex.word}
                        className="flex items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span
                              lang="ja"
                              className="font-serif text-base font-medium text-sumi"
                            >
                              {ex.word}
                            </span>
                            <span className="font-mono text-xs text-nezumi">
                              {ex.romaji}
                            </span>
                          </div>
                          <p className="text-xs text-sumi/80">{ex.meaningId}</p>
                        </div>
                        <AudioButton text={ex.word} size="sm" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Link to dedicated detail route /kana/:script/:char */}
                <Link
                  to={`/kana/${script}/${encodeURIComponent(
                    detailQuery.data.char
                  )}`}
                  className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-sumi bg-sumi px-4 py-2.5 text-xs font-medium text-kinari transition-colors hover:border-shu hover:bg-shu"
                >
                  <span>Buka Halaman Detail Karakter</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
      )}
    </div>
  );
}
