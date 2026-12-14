import { RotateCcw } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import {
  useCreateQuiz,
  useQuizDetail,
} from "../../kana-test/api/quizzes.api";

export default function VocabQuizResultPage() {
  const { id } = useParams<{ id: string }>();
  const sessionId = Number(id);
  const navigate = useNavigate();

  const { data, isLoading, isError } = useQuizDetail(sessionId);
  const retryMutation = useCreateQuiz();

  if (isLoading) {
    return <LoadingState label="Memuat hasil Tes Kosakata..." />;
  }

  if (isError || !data || data.kind !== "vocabulary") {
    return (
      <div className="mx-auto max-w-3xl space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Hasil Tes Kosakata tidak ditemukan.
        </p>
        <Link to="/tes?kategori=kosakata">
          <Button size="sm">Kembali ke Pusat Tes</Button>
        </Link>
      </div>
    );
  }

  const handleRetryWrong = async () => {
    try {
      const created = await retryMutation.mutateAsync({
        kind: "vocabulary",
        config: { retryFromSessionId: data.sessionId },
      });
      void navigate(`/tes/kosakata/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengulang soal yang salah.",
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="kincha">Tes Kosakata N5</Badge>
            <h1 className="mt-2 font-serif text-2xl font-bold text-sumi">
              Hasil Evaluasi Sesi #{data.sessionId}
            </h1>
          </div>

          <div className="text-right">
            <span
              className={cn(
                "block font-mono text-4xl font-bold tabular-nums",
                data.scorePercent >= 80
                  ? "text-matcha"
                  : data.scorePercent >= 60
                    ? "text-sumi"
                    : "text-benicha",
              )}
            >
              {data.scorePercent}%
            </span>
            <span className="font-mono text-xs text-nezumi">
              {data.correct} / {data.total} benar
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-hai pt-4">
          {data.wrongItems.length > 0 ? (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleRetryWrong()}
              disabled={retryMutation.isPending}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ulangi yang Salah ({data.wrongItems.length})</span>
            </Button>
          ) : null}

          <Link to="/tes?kategori=kosakata">
            <Button variant="secondary" size="sm">
              Tes Kosakata Baru
            </Button>
          </Link>

          <Link to="/dasbor">
            <Button variant="outline" size="sm">
              Kembali ke Dasbor
            </Button>
          </Link>
        </div>
      </header>

      {data.wrongItems.length > 0 ? (
        <section className="space-y-3 rounded-[6px] border border-hai bg-kinari p-5">
          <h2 className="font-serif text-lg font-bold text-sumi">
            Daftar Jawaban Perlu Diulang ({data.wrongItems.length})
          </h2>
          <div className="divide-y divide-hai">
            {data.wrongItems.map((item) => (
              <div key={item.index} className="space-y-1.5 py-3">
                <p className="font-serif text-base font-bold text-sumi">
                  {item.prompt}
                </p>
                <div className="flex flex-wrap gap-3 text-xs">
                  <span className="text-benicha">
                    Jawaban Anda: <strong>{item.userAnswer}</strong>
                  </span>
                  <span className="text-matcha">
                    Jawaban Benar: <strong>{item.correctAnswer}</strong>
                  </span>
                </div>
                <p className="text-xs text-nezumi">{item.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-[6px] border border-matcha/40 bg-matcha/10 p-5 text-sm font-medium text-matcha">
          Sempurna! Seluruh kosakata pada sesi ini berhasil Anda jawab dengan
          benar.
        </section>
      )}
    </div>
  );
}
