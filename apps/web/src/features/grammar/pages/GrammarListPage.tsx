import type { GrammarContentBlock } from "@samido/shared";
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Layers,
  Sparkles,
} from "lucide-react";
import * as React from "react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { SentenceDiagram } from "../../../components/japanese/SentenceDiagram";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { stripFuriganaForSpeech } from "../../../lib/furigana";
import { cn } from "../../../lib/utils";
import {
  type GrammarPointDto,
  useGrammarLessons,
  useToggleReadingPreferences,
} from "../api/grammar.api";
import { ParticleComparisonModule } from "../components/ParticleComparisonModule";

type GrammarTab = "chapters" | "particles" | "verbs";

export function ReadingPreferenceControls() {
  const { showFurigana, showRomaji, toggleFurigana, toggleRomaji } =
    useToggleReadingPreferences();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void toggleFurigana()}
        aria-pressed={showFurigana}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
          showFurigana
            ? "border-shu bg-shu/10 text-shu"
            : "border-hai bg-washi text-nezumi hover:border-sumi hover:text-sumi"
        )}
      >
        {showFurigana ? (
          <Eye className="h-3.5 w-3.5" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" />
        )}
        <span>Furigana: {showFurigana ? "Aktif" : "Mati"}</span>
      </button>

      <button
        type="button"
        onClick={() => void toggleRomaji()}
        aria-pressed={showRomaji}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
          showRomaji
            ? "border-shu bg-shu/10 text-shu"
            : "border-hai bg-washi text-nezumi hover:border-sumi hover:text-sumi"
        )}
      >
        {showRomaji ? (
          <Eye className="h-3.5 w-3.5" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" />
        )}
        <span>Romaji: {showRomaji ? "Aktif" : "Mati"}</span>
      </button>
    </div>
  );
}

function renderInlineMarkdown(md: string): React.ReactNode {
  const parts = md.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-sumi">
          <FuriganaText text={part.slice(2, -2)} />
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic text-sumi">
          <FuriganaText text={part.slice(1, -1)} />
        </em>
      );
    }
    return <FuriganaText key={idx} text={part} />;
  });
}

export function GrammarContentBlockRenderer({
  block,
}: {
  block: GrammarContentBlock;
}) {
  if (block.type === "text") {
    return (
      <p className="text-sm leading-relaxed text-sumi/90">
        {renderInlineMarkdown(block.md)}
      </p>
    );
  }

  if (block.type === "pattern") {
    return (
      <div className="rounded-[4px] border-l-4 border-shu bg-washi px-4 py-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-shu">
          Rumus Pola Kalimat
        </span>
        <p className="mt-0.5 font-serif text-base font-bold text-sumi">
          <FuriganaText text={block.value} />
        </p>
      </div>
    );
  }

  if (block.type === "example") {
    return (
      <SentenceDiagram
        jp={block.jp}
        romaji={block.romaji}
        id={block.id}
      />
    );
  }

  if (block.type === "comparison") {
    return (
      <div className="overflow-hidden rounded-[6px] border border-hai bg-washi">
        <div className="border-b border-hai bg-kinari px-4 py-2.5">
          <h4 className="font-serif text-sm font-bold text-sumi">
            {block.title}
          </h4>
        </div>
        <div className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-shu">
            {block.leftLabel}
          </div>
          <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-matcha">
            {block.rightLabel}
          </div>
        </div>
        <div className="divide-y divide-hai">
          {block.rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0"
            >
              <div className="px-4 py-3 text-xs text-sumi">
                <FuriganaText text={row.left} />
              </div>
              <div className="px-4 py-3 text-xs text-sumi">
                <FuriganaText text={row.right} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "conjugation-table") {
    const entries: Array<{ label: string; value?: string }> = [
      { label: "Bentuk Kamus (辞書形)", value: block.forms.dictionary },
      { label: "Sopan Positif (～ます)", value: block.forms.masu },
      { label: "Sopan Negatif (～ません)", value: block.forms.masen },
      { label: "Lampau Positif (～ました)", value: block.forms.mashita },
      { label: "Lampau Negatif (～ませんでした)", value: block.forms.masendeshita },
      { label: "Bentuk Sambung (～て)", value: block.forms.te },
      { label: "Lampau Biasa (～た)", value: block.forms.ta },
    ].filter((e) => Boolean(e.value));

    return (
      <div className="overflow-hidden rounded-[6px] border border-hai bg-washi">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai bg-kinari px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-lg font-bold text-sumi">
              <FuriganaText text={block.word} />
            </span>
            <span className="text-xs text-nezumi">({block.meaning_id})</span>
          </div>
          <Badge variant="kincha">{block.group}</Badge>
        </div>

        <div className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2">
          {entries.map((entry) => (
            <div
              key={entry.label}
              className="flex items-center justify-between gap-2 px-4 py-2.5"
            >
              <div>
                <span className="block text-[11px] text-nezumi">
                  {entry.label}
                </span>
                <span className="font-serif text-base font-medium text-sumi">
                  <FuriganaText text={entry.value ?? ""} />
                </span>
              </div>
              {entry.value ? (
                <AudioButton
                  text={stripFuriganaForSpeech(entry.value)}
                  size="sm"
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export default function GrammarListPage() {
  const [activeTab, setActiveTab] = React.useState<GrammarTab>("chapters");

  const chaptersQuery = useGrammarLessons();
  const particlesQuery = useGrammarLessons(
    activeTab === "particles" ? "particle" : undefined
  );
  const verbsQuery = useGrammarLessons(
    activeTab === "verbs" ? "verb" : undefined
  );
  const adjectivesQuery = useGrammarLessons(
    activeTab === "verbs" ? "adjective" : undefined
  );

  if (chaptersQuery.isLoading) {
    return <LoadingState label="Memuat kurikulum Tata Bahasa N5..." />;
  }

  if (chaptersQuery.isError || !chaptersQuery.data) {
    return (
      <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Gagal memuat daftar bab tata bahasa. Pastikan server API berjalan.
      </div>
    );
  }

  const lessons = chaptersQuery.data.lessons;
  const completedCount = lessons.filter((l) => l.isCompleted).length;
  const progressPercent =
    lessons.length > 0
      ? Math.round((completedCount / lessons.length) * 100)
      : 0;

  const verbAndAdjPoints: GrammarPointDto[] = [
    ...(verbsQuery.data?.points ?? []),
    ...(adjectivesQuery.data?.points ?? []),
  ];

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 3 • <span lang="ja">初級文法</span> (JLPT N5)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Tata Bahasa Dasar N5 & Diagram Kalimat S-O-P
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Disusun selaras dengan urutan Minna no Nihongo I (Bab 1–25), lengkap
            dengan perbandingan struktur Jepang (S-O-P) vs Indonesia (S-P-O).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-[6px] border border-hai bg-kinari px-4 py-3">
          <div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-nezumi">Bab Diselesaikan</span>
              <span className="font-mono font-semibold text-sumi">
                {completedCount} / {lessons.length} Bab ({progressPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-48 overflow-hidden rounded-[2px] bg-washi">
              <div
                className="h-full bg-shu transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <HankoStamp character="文" />
        </div>
      </header>

      {/* Tabs & Reading Preference Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Navigasi materi tata bahasa"
          className="inline-flex flex-wrap rounded-[6px] border border-hai bg-kinari p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chapters"}
            onClick={() => setActiveTab("chapters")}
            className={cn(
              "flex items-center gap-2 rounded-[4px] px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
              activeTab === "chapters"
                ? "bg-shu text-kinari"
                : "text-sumi hover:bg-washi"
            )}
          >
            <BookOpen className="h-4 w-4" />
            <span>Per Bab (1–25)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "particles"}
            onClick={() => setActiveTab("particles")}
            className={cn(
              "flex items-center gap-2 rounded-[4px] px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
              activeTab === "particles"
                ? "bg-shu text-kinari"
                : "text-sumi hover:bg-washi"
            )}
          >
            <Layers className="h-4 w-4" />
            <span>
              Fokus Partikel (<span lang="ja">は・が・を・に・で・へ</span>)
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "verbs"}
            onClick={() => setActiveTab("verbs")}
            className={cn(
              "flex items-center gap-2 rounded-[4px] px-4 py-2 text-xs font-semibold transition-colors sm:text-sm",
              activeTab === "verbs"
                ? "bg-shu text-kinari"
                : "text-sumi hover:bg-washi"
            )}
          >
            <Sparkles className="h-4 w-4" />
            <span>Verba & Kata Sifat</span>
          </button>
        </div>

        <ReadingPreferenceControls />
      </div>

      {/* Tab 1: Per Bab (1-25) */}
      {activeTab === "chapters" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {lessons.map((lesson) => (
            <Link
              key={lesson.chapter}
              to={`/tata-bahasa/${lesson.chapter}`}
              className="group flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5 transition-all hover:border-sumi hover:shadow-paper"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-[4px] border border-hai bg-washi px-2.5 py-0.5 font-mono text-xs font-bold text-shu">
                    Bab {lesson.chapter}
                  </span>
                  {lesson.isCompleted ? (
                    <Badge variant="matcha" className="gap-1">
                      <Check className="h-3 w-3" /> Selesai
                    </Badge>
                  ) : (
                    <Badge variant="outline">Tersedia</Badge>
                  )}
                </div>

                <h2 className="font-serif text-lg font-bold text-sumi group-hover:text-shu">
                  {lesson.title}
                </h2>
                <p className="text-xs leading-relaxed text-nezumi">
                  {lesson.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-hai pt-3 text-xs font-semibold text-shu">
                <span>Pelajari Bab {lesson.chapter} & Diagram S-O-P</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {/* Tab 2: Fokus Partikel */}
      {activeTab === "particles" ? (
        <div className="space-y-6">
          <ParticleComparisonModule />

          {particlesQuery.isLoading ? (
            <LoadingState label="Memuat rangkuman Fokus Partikel..." />
          ) : (
            (particlesQuery.data?.points ?? []).map((pt) => (
              <article
                key={pt.id}
                className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="shu">Partikel</Badge>
                      {pt.chapter ? (
                        <span className="font-mono text-xs text-nezumi">
                          Bab {pt.chapter}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1 font-serif text-xl font-bold text-sumi">
                      {pt.title}
                    </h2>
                  </div>

                  {pt.chapter ? (
                    <Link to={`/tata-bahasa/${pt.chapter}`}>
                      <Button variant="secondary" size="sm" className="gap-1.5">
                        <span>Buka Bab {pt.chapter}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : null}
                </div>

                <div className="space-y-4">
                  {pt.content.map((block, idx) => (
                    <GrammarContentBlockRenderer key={idx} block={block} />
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}

      {/* Tab 3: Verba & Kata Sifat */}
      {activeTab === "verbs" ? (
        <div className="space-y-6">
          {verbsQuery.isLoading || adjectivesQuery.isLoading ? (
            <LoadingState label="Memuat konjugasi Verba & Kata Sifat..." />
          ) : (
            verbAndAdjPoints.map((pt) => (
              <article
                key={pt.id}
                className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="kincha">
                        {pt.topic === "verb" ? "Verba" : "Kata Sifat"}
                      </Badge>
                      {pt.chapter ? (
                        <span className="font-mono text-xs text-nezumi">
                          Bab {pt.chapter}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1 font-serif text-xl font-bold text-sumi">
                      {pt.title}
                    </h2>
                  </div>

                  {pt.chapter ? (
                    <Link to={`/tata-bahasa/${pt.chapter}`}>
                      <Button variant="secondary" size="sm" className="gap-1.5">
                        <span>Buka Bab {pt.chapter}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : null}
                </div>

                <div className="space-y-4">
                  {pt.content.map((block, idx) => (
                    <GrammarContentBlockRenderer key={idx} block={block} />
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
