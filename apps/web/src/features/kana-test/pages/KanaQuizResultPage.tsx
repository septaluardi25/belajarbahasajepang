import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import {
  useCreateQuiz,
  useQuizDetail,
} from "../api/quizzes.api";

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "1 detik";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} detik`;
  return `${mins} menit ${secs} detik`;
}

export default function KanaQuizResultPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const sessionId = Number(rawId);
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuizDetail(sessionId);
  const retryMutation = useCreateQuiz();

  if (isLoading) {
    return <LoadingState label="Menyiapkan lembar evaluasi hasil tes..." />;
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Data hasil sesi tes tidak ditemukan.{" "}
        <Link to="/tes/kana" className="font-semibold underline">
          Kembali ke pengaturan tes
        </Link>
        .
      </div>
    );
  }

  if (data.kind !== "kana") {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-hai bg-kinari p-6 text-center shadow-paper">
        <p className="font-serif text-lg font-bold text-sumi">
          Hasil sesi #{sessionId} adalah Tes Tata Bahasa, bukan Tes Kana.
        </p>
        <Link
          to={`/tes/tata-bahasa/${sessionId}/hasil`}
          className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-shu px-4 py-2 text-xs font-medium text-kinari"
        >
          Buka Hasil Tes Tata Bahasa →
        </Link>
      </div>
    );
  }

  const stampChar =
    data.scorePercent >= 80 ? "優" : data.scorePercent >= 60 ? "良" : "可";

  const handleRetryWrong = async () => {
    try {
      const created = await retryMutation.mutateAsync({
        kind: "kana",
        config: {
          retryFromSessionId: data.sessionId,
        },
      });
      void navigate(`/tes/kana/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal membuat sesi pengulangan soal salah."
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Summary Score Card */}
      <div className="rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8">
        <div className="flex flex-col justify-between gap-6 border-b border-hai pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-shu">
              Lembar Evaluasi • <span lang="ja">成績表</span>
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
              Hasil Tes Membaca Kana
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
                Skor Akhir
              </span>
              <p className="font-mono text-4xl font-bold text-shu">
                {data.scorePercent}%
              </p>
            </div>
            <HankoStamp character={stampChar} />
          </div>
        </div>

        {/* Metrics Grid */}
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
              <span>Perlu Diulang</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-sumi">
              {data.wrongItems.length} Kata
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

        {/* Actions */}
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

            <Link to="/tes/kana">
              <Button variant="secondary" className="gap-2">
                <Sparkles className="h-4 w-4 text-shu" />
                <span>Mulai Tes Baru</span>
              </Button>
            </Link>
          </div>

          <Link
            to="/dasbor#riwayat"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-nezumi transition-colors hover:text-shu"
          >
            <History className="h-4 w-4" />
            <span>Lihat Semua Riwayat Skor</span>
          </Link>
        </div>
      </div>

      {/* Wrong Answers Review Section */}
      {data.wrongItems.length > 0 ? (
        <section className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
          <div className="flex items-center justify-between border-b border-hai pb-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-sumi">
                Daftar Kata yang Dijawab Salah ({data.wrongItems.length})
              </h2>
              <p className="text-xs text-nezumi">
                Pelajari kembali bacaan dan arti kata di bawah ini sebelum
                mengulangi tes.
              </p>
            </div>
            <Badge variant="kincha">Evaluasi</Badge>
          </div>

          <div className="divide-y divide-hai rounded-[4px] border border-hai bg-washi">
            {data.wrongItems.map((item) => (
              <div
                key={item.index}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span
                      lang="ja"
                      className="font-serif text-2xl font-bold text-sumi"
                    >
                      {item.prompt}
                    </span>
                    <span className="font-mono text-sm font-bold text-matcha">
                      Benar: {item.correctAnswer}
                    </span>
                    <span className="font-mono text-xs text-benicha line-through">
                      Jawabanmu: {item.userAnswer}
                    </span>
                  </div>
                  <p className="text-xs text-sumi/90">{item.explanation}</p>
                </div>

                <AudioButton
                  text={item.prompt}
                  label="Putar Suara"
                  size="sm"
                />
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="rounded-[6px] border border-matcha bg-kinari p-6 text-center">
          <p className="font-serif text-lg font-bold text-matcha">
            Sempurna! Seluruh kata pada sesi ini dijawab dengan benar.
          </p>
        </div>
      )}
    </div>
  );
}
