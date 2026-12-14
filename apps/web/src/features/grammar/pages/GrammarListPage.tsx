import {
  ArrowRight,
  BookOpen,
  Check,
  Layers,
  Sparkles,
} from "lucide-react";
import * as React from "react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import {
  type GrammarPointDto,
  useGrammarLessons,
} from "../api/grammar.api";
import { ConjugationOverviewModule } from "../components/ConjugationOverviewModule";
import {
  GrammarContentBlockRenderer,
  ReadingPreferenceControls,
} from "../components/GrammarContentRenderer";
import { ParticleComparisonModule } from "../components/ParticleComparisonModule";

type GrammarTab = "chapters" | "particles" | "verbs";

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
        Gagal memuat daftar bab tata bahasa. Muat ulang halaman untuk mencoba lagi.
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

        <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-[6px] border border-hai bg-kinari px-4 py-3 lg:w-auto">
          <div className="min-w-0 flex-1 sm:flex-none">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-nezumi">Bab Diselesaikan</span>
              <span className="font-mono font-semibold text-sumi">
                {completedCount} / {lessons.length} Bab ({progressPercent}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-washi sm:w-48">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Navigasi materi tata bahasa"
          className="flex w-full flex-wrap gap-1 rounded-[6px] border border-hai bg-kinari p-1 sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chapters"}
            onClick={() => setActiveTab("chapters")}
            className={cn(
              "flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm",
              activeTab === "chapters"
                ? "bg-shu text-on-accent"
                : "text-sumi hover:bg-washi"
            )}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Per Bab (1–25)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "particles"}
            onClick={() => setActiveTab("particles")}
            className={cn(
              "flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm",
              activeTab === "particles"
                ? "bg-shu text-on-accent"
                : "text-sumi hover:bg-washi"
            )}
          >
            <Layers className="h-4 w-4 shrink-0" />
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
              "flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm",
              activeTab === "verbs"
                ? "bg-shu text-on-accent"
                : "text-sumi hover:bg-washi"
            )}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Verba &amp; Kata Sifat</span>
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
                className="min-w-0 space-y-4 rounded-[6px] border border-hai bg-kinari p-4 shadow-paper sm:p-6"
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
          <ConjugationOverviewModule />

          {verbsQuery.isLoading || adjectivesQuery.isLoading ? (
            <LoadingState label="Memuat konjugasi Verba & Kata Sifat..." />
          ) : (
            verbAndAdjPoints.map((pt) => (
              <article
                key={pt.id}
                className="min-w-0 space-y-4 rounded-[6px] border border-hai bg-kinari p-4 shadow-paper sm:p-6"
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
