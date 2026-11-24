import {
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useAuthStore } from "../../../stores/auth.store";
import {
  useGrammarLessonDetail,
  useToggleGrammarChapter,
} from "../api/grammar.api";
import {
  GrammarContentBlockRenderer,
  ReadingPreferenceControls,
} from "../components/GrammarContentRenderer";

export default function GrammarDetailPage() {
  const { bab } = useParams<{ bab: string }>();
  const chapter = Number(bab);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const { data, isLoading, isError } = useGrammarLessonDetail(chapter);
  const toggleChapterMutation = useToggleGrammarChapter(chapter);

  if (isLoading) {
    return <LoadingState label={`Memuat materi Tata Bahasa Bab ${bab}...`} />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Bab tata bahasa yang Anda cari tidak ditemukan.
        </p>
        <Link
          to="/tata-bahasa"
          className="inline-flex items-center gap-2 text-xs font-semibold text-shu hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Bab Tata Bahasa
        </Link>
      </div>
    );
  }

  const handleToggleCompleted = () => {
    if (!user) {
      void navigate(`/masuk?next=/tata-bahasa/${data.chapter}`);
      return;
    }
    toggleChapterMutation.mutate(!data.isCompleted);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Top Breadcrumb & Reading Preference Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hai pb-4">
        <Link
          to="/tata-bahasa"
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi transition-colors hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Kurikulum Tata Bahasa (Bab 1–25)</span>
        </Link>

        <ReadingPreferenceControls />
      </div>

      {/* Chapter Header Card */}
      <header className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="shu">Bab {data.chapter}</Badge>
            {data.isCompleted ? (
              <Badge variant="matcha" className="gap-1">
                <Check className="h-3 w-3" /> Bab Selesai
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleCompleted}
              disabled={toggleChapterMutation.isPending}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors",
                data.isCompleted
                  ? "border-matcha bg-matcha/10 text-matcha hover:bg-matcha/20"
                  : "border-hai bg-washi text-sumi hover:border-shu hover:text-shu"
              )}
            >
              <Check className="h-3.5 w-3.5" />
              {user
                ? data.isCompleted
                  ? "Bab selesai dipelajari"
                  : "Tandai bab selesai"
                : "Masuk untuk tandai selesai"}
            </button>

            <Link to={`/tes/tata-bahasa?chapter=${data.chapter}`}>
              <Button variant="secondary" size="sm" className="gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-shu" />
                <span>Latihan Soal Bab {data.chapter}</span>
              </Button>
            </Link>
          </div>
        </div>

        <h1 className="mt-4 font-serif text-2xl font-bold text-sumi sm:text-3xl">
          {data.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-nezumi">
          {data.summary}
        </p>
      </header>

      {/* Grammar Points List */}
      <div className="space-y-6">
        {data.points.map((point, index) => (
          <article
            key={point.id}
            className="space-y-5 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hai pb-4">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-shu">
                  Poin {data.chapter}.{index + 1} •{" "}
                  {point.topic === "particle"
                    ? "Partikel"
                    : point.topic === "verb"
                      ? "Konjugasi Verba"
                      : point.topic === "adjective"
                        ? "Kata Sifat"
                        : "Pola Kalimat"}
                </span>
                <h2 className="mt-1 font-serif text-xl font-bold text-sumi">
                  {point.title}
                </h2>
              </div>

              <span className="rounded-[4px] border border-hai bg-washi px-3 py-1 font-serif text-xs font-semibold text-sumi">
                {point.pattern}
              </span>
            </div>

            <div className="space-y-4">
              {point.content.map((block, bIdx) => (
                <GrammarContentBlockRenderer key={bIdx} block={block} />
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Bottom Chapter Navigation & Action */}
      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-hai bg-kinari p-5">
        <div className="flex items-center gap-3">
          {data.chapter > 1 ? (
            <Link to={`/tata-bahasa/${data.chapter - 1}`}>
              <Button variant="secondary" size="sm" className="gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Bab {data.chapter - 1}</span>
              </Button>
            </Link>
          ) : null}

          {data.chapter < 25 ? (
            <Link to={`/tata-bahasa/${data.chapter + 1}`}>
              <Button variant="secondary" size="sm" className="gap-1.5">
                <span>Bab {data.chapter + 1}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant={data.isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={handleToggleCompleted}
            disabled={toggleChapterMutation.isPending}
            className="gap-1.5"
          >
            <Check className="h-4 w-4" />
            <span>
              {data.isCompleted ? "Sudah Ditandai Selesai" : "Tandai Bab Selesai"}
            </span>
          </Button>

          <Link to={`/tes/tata-bahasa?chapter=${data.chapter}`}>
            <Button variant="secondary" size="sm" className="gap-1.5">
              <span>Uji Pemahaman Bab {data.chapter} →</span>
            </Button>
          </Link>
        </div>
      </footer>
    </div>
  );
}
