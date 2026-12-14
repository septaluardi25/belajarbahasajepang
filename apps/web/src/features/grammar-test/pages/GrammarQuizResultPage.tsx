import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import {
  useCreateQuiz,
  useQuizDetail,
} from "../../kana-test/api/quizzes.api";

const TOPIC_LABELS: Record<string, string> = {
  particle: "Partikel (助詞)",
  verb: "Konjugasi Verba (動詞)",
  adjective: "Kata Sifat (形容詞)",
  other: "Pola Kalimat & Ungkapan",
};

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "1 detik";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins} menit ${secs} detik` : `${secs} detik`;
}

export default function GrammarQuizResultPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const sessionId = Number(rawId);
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuizDetail(sessionId);
  const retryMutation = useCreateQuiz();

  if (isLoading) {
    return <LoadingState label="Menyiapkan hasil evaluasi Tata Bahasa..." />;
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Hasil evaluasi tidak ditemukan.{" "}
        <Link to="/tes/tata-bahasa" className="font-semibold underline">
          Kembali ke pengaturan tes
        </Link>
        .
      </div>
    );
  }

  if (data.kind !== "grammar") {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Hasil sesi #{sessionId} adalah Tes Kana, bukan Tes Tata Bahasa.
        </p>
        <Link
          to={`/tes/kana/${sessionId}/hasil`}
          className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-shu px-4 py-2 text-xs font-medium text-kinari"
        >
          Buka Hasil Tes Kana →
        </Link>
      </div>
    );
  }

  const stampChar =
    data.scorePercent >= 80 ? "優" : data.scorePercent >= 60 ? "良" : "可";

  const handleRetryWrong = async () => {
    try {
      const created = await retryMutation.mutateAsync({
        kind: "grammar",
        config: { retryFromSessionId: data.sessionId },
      });
      void navigate(`/tes/tata-bahasa/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal membuat sesi pengulangan soal salah."
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Main Score Summary */}
      <div className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8">
        <div className="flex flex-col justify-between gap-6 border-b border-hai pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-shu">
              Lembar Evaluasi Tata Bahasa • <span lang="ja">成績表</span>
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
              Hasil Tes Tata Bahasa N5
            </h1>
            <p className="mt-1 text-xs text-nezumi">
              Sesi #{data.sessionId} • Diselesaikan pada{" "}
              {new Date(data.finishedAt ?? data.startedAt).toLocaleString(
                "id-ID"
              )}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs uppercase tracking-widest text-nezumi">
                Skor Total
              </span>
              <p className="font-mono text-4xl font-bold text-shu">
                {data.scorePercent}%
              </p>
            </div>
            <HankoStamp character={stampChar} />
          </div>
        </div>

        {/* Metrics Row */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[4px] border border-hai bg-washi p-4">
            <div className="flex items-center gap-2 text-xs text-nezumi">
              <CheckCircle2 className="h-4 w-4 text-matcha" />
              <span>Jawaban Benar</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-sumi">
              {data.correct} / {data.total}
            </p>
          </div>

          <div className="rounded-[4px] border border-hai bg-washi p-4">
            <div className="flex items-center gap-2 text-xs text-nezumi">
              <AlertCircle className="h-4 w-4 text-benicha" />
              <span>Perlu Diperbaiki</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-sumi">
              {data.wrongItems.length} Soal
            </p>
          </div>

          <div className="rounded-[4px] border border-hai bg-washi p-4">
            <div className="flex items-center gap-2 text-xs text-nezumi">
              <Clock className="h-4 w-4 text-kincha" />
              <span>Durasi Pengerjaan</span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-sumi">
              {formatDuration(data.durationSeconds)}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hai pt-6">
          <div className="flex flex-wrap items-center gap-3">
            {data.wrongItems.length > 0 ? (
              <Button
                type="button"
                onClick={() => void handleRetryWrong()}
                disabled={retryMutation.isPending}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {retryMutation.isPending
                    ? "Menyiapkan Soal..."
                    : `Ulangi yang salah (${data.wrongItems.length} soal)`}
                </span>
              </Button>
            ) : null}

            <Link to="/tes/tata-bahasa">
              <Button variant="secondary" className="gap-2">
                <Sparkles className="h-4 w-4 text-shu" />
                <span>Tes Tata Bahasa Baru</span>
              </Button>
            </Link>
          </div>

          <Link
            to="/dasbor#riwayat"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-nezumi hover:text-shu"
          >
            <History className="h-4 w-4" />
            <span>Lihat Semua Riwayat Skor</span>
          </Link>
        </div>
      </div>

      {/* Topic Breakdown & Recommended Chapters Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Akurasi per Topik */}
        <section className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
          <h2 className="border-b border-hai pb-2.5 font-serif text-lg font-bold text-sumi">
            Akurasi per Topik
          </h2>
          <div className="space-y-3.5">
            {data.topicBreakdown.map((item) => (
              <div key={item.topic} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sumi">
                    {TOPIC_LABELS[item.topic] ?? item.topic}
                  </span>
                  <span className="font-mono font-bold text-sumi">
                    {item.accuracyPercent}% ({item.correct}/{item.total})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-[2px] bg-washi">
                  <div
                    className={cn(
                      "h-full transition-all",
                      item.accuracyPercent >= 80
                        ? "bg-matcha"
                        : item.accuracyPercent >= 60
                          ? "bg-kincha"
                          : "bg-benicha"
                    )}
                    style={{ width: `${item.accuracyPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Rekomendasi Bab yang Perlu Diulang (< 60%) */}
        <section className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
          <h2 className="border-b border-hai pb-2.5 font-serif text-lg font-bold text-sumi">
            Rekomendasi Bab untuk Diulang (&lt; 60%)
          </h2>

          {data.recommendedChapters.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs text-nezumi">
                Akurasi pada bab berikut masih di bawah 60%. Pelajari kembali
                diagram kalimat dan polanya:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                {data.recommendedChapters.map((ch) => (
                  <Link
                    key={ch}
                    to={`/tata-bahasa/${ch}`}
                    className="inline-flex items-center gap-2 rounded-[4px] border border-kincha bg-washi px-3.5 py-2 text-xs font-semibold text-sumi transition-colors hover:border-shu hover:text-shu"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-shu" />
                    <span>Ulangi Materi Bab {ch} →</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-matcha/40 bg-washi p-4 text-xs text-matcha">
              Bagus! Seluruh bab yang diujikan pada sesi ini mencapai akurasi ≥
              60%.
            </div>
          )}
        </section>
      </div>

      {/* Daftar Jawaban Salah + Penjelasan */}
      {data.wrongItems.length > 0 ? (
        <section className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
          <div className="flex items-center justify-between border-b border-hai pb-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-sumi">
                Evaluasi Jawaban Salah ({data.wrongItems.length})
              </h2>
              <p className="text-xs text-nezumi">
                Perhatikan penjelasan tata bahasa di bawah ini sebelum mengulangi
                soal yang salah.
              </p>
            </div>
            <Badge variant="kincha">Pembahasan</Badge>
          </div>

          <div className="divide-y divide-hai rounded-[4px] border border-hai bg-washi">
            {data.wrongItems.map((item) => (
              <div key={item.index} className="space-y-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-serif text-base font-bold text-sumi">
                    <FuriganaText text={item.prompt} />
                  </p>
                  {item.lessonChapter ? (
                    <Link
                      to={`/tata-bahasa/${item.lessonChapter}`}
                      className="text-xs font-semibold text-shu hover:underline"
                    >
                      Bab {item.lessonChapter} →
                    </Link>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono text-benicha line-through">
                    Jawabanmu: <FuriganaText text={item.userAnswer} />
                  </span>
                  <span className="font-mono font-bold text-matcha">
                    Benar: <FuriganaText text={item.correctAnswer} />
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-sumi/90">
                  <FuriganaText text={item.explanation} />
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
