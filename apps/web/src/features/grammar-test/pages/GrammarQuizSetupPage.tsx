import { zodResolver } from "@hookform/resolvers/zod";
import {
  type GrammarQuizConfigInput,
  type GrammarTopic,
  grammarQuizConfigSchema,
} from "@samido/shared";
import { BookCheck, Check, Layers, Sparkles } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useGrammarLessons } from "../../grammar/api/grammar.api";
import { useCreateQuiz } from "../../kana-test/api/quizzes.api";

const TOPIC_OPTIONS: Array<{
  value: GrammarTopic;
  title: string;
  jp: string;
  desc: string;
}> = [
  {
    value: "particle",
    title: "Fokus Partikel",
    jp: "助詞 (は・が・を・に・で・へ・も・の・と)",
    desc: "Latihan penempatan partikel fungsi kalimat secara tepat.",
  },
  {
    value: "verb",
    title: "Konjugasi Verba",
    jp: "動詞 (ます・て・ない・辞書形・た)",
    desc: "Latihan perubahan kata kerja bentuk sopan, sambung, kamus & lampau.",
  },
  {
    value: "adjective",
    title: "Kata Sifat & Pengiring",
    jp: "形容詞 (い・な)",
    desc: "Latihan bentuk positif/negatif dan penggabungan kata sifat.",
  },
];

const COUNT_OPTIONS: Array<GrammarQuizConfigInput["count"]> = [10, 15, 20];

export default function GrammarQuizSetupPage({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialChapterParam = Number(searchParams.get("chapter"));
  const defaultChapters =
    Number.isInteger(initialChapterParam) &&
    initialChapterParam >= 1 &&
    initialChapterParam <= 25
      ? [initialChapterParam]
      : [1];

  const lessonsQuery = useGrammarLessons();
  const createQuizMutation = useCreateQuiz();

  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<GrammarQuizConfigInput>({
    resolver: zodResolver(grammarQuizConfigSchema),
    defaultValues: {
      scope: "chapters",
      chapters: defaultChapters,
      topic: null,
      count: 10,
    },
  });

  const scope = useWatch({ control, name: "scope" });
  const selectedChapters = useWatch({ control, name: "chapters" }) ?? [];
  const selectedTopic = useWatch({ control, name: "topic" });
  const selectedCount = useWatch({ control, name: "count" });

  const availableLessons = lessonsQuery.data?.lessons ?? [];

  const toggleChapter = (chapter: number) => {
    const exists = selectedChapters.includes(chapter);
    const next = exists
      ? selectedChapters.filter((c) => c !== chapter)
      : [...selectedChapters, chapter].sort((a, b) => a - b);
    setValue("chapters", next, { shouldValidate: true });
  };

  const selectAllAvailableChapters = () => {
    setValue(
      "chapters",
      availableLessons.map((l) => l.chapter),
      { shouldValidate: true }
    );
  };

  const onSubmit = async (values: GrammarQuizConfigInput) => {
    try {
      const created = await createQuizMutation.mutateAsync({
        kind: "grammar",
        config: values,
      });
      void navigate(`/tes/tata-bahasa/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal membuat sesi tes Tata Bahasa."
      );
    }
  };

  if (lessonsQuery.isLoading) {
    return <LoadingState label="Memuat daftar bab Tata Bahasa N5..." />;
  }

  return (
    <div className={embedded ? "space-y-6" : "mx-auto max-w-4xl space-y-8"}>
      {!embedded ? (
        <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-shu">
              Fitur 4 • <span lang="ja">文法テスト</span> (JLPT N5)
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
              Tes Tata Bahasa Dasar N5
            </h1>
            <p className="mt-1 text-sm text-nezumi">
              Latihan 4 tipe soal interaktif: Pilih Partikel, Konjugasi Verba/Kata
              Sifat (ketik live Hiragana), Susun Kalimat S-O-P, dan Pilihan Ganda.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/dasbor#riwayat"
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-hai bg-kinari px-3 py-2 text-xs font-medium text-sumi transition-colors hover:border-shu hover:text-shu"
            >
              <BookCheck className="h-3.5 w-3.5 text-shu" />
              <span>Riwayat Skor</span>
            </Link>
            <HankoStamp character="文" />
          </div>
        </header>
      ) : null}

      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-8 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8"
      >
        {/* 1. Pilih Cakupan: Per Bab vs Per Topik */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-lg font-bold text-sumi">
              1. Pilih Cakupan Tes
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setValue("scope", "chapters", { shouldValidate: true });
                setValue("topic", null);
                if (selectedChapters.length === 0) {
                  setValue("chapters", [1], { shouldValidate: true });
                }
              }}
              className={cn(
                "rounded-[6px] border p-4 text-left transition-all",
                scope === "chapters"
                  ? "border-2 border-shu bg-washi shadow-paper"
                  : "border-hai bg-washi/60 hover:border-sumi"
              )}
            >
              <span className="font-serif text-base font-bold text-sumi">
                Per Bab (Minna no Nihongo I)
              </span>
              <p className="mt-1 text-xs text-nezumi">
                Centang satu atau beberapa bab tertentu untuk difokuskan.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setValue("scope", "topic", { shouldValidate: true });
                if (!selectedTopic) {
                  setValue("topic", "particle", { shouldValidate: true });
                }
              }}
              className={cn(
                "rounded-[6px] border p-4 text-left transition-all",
                scope === "topic"
                  ? "border-2 border-shu bg-washi shadow-paper"
                  : "border-hai bg-washi/60 hover:border-sumi"
              )}
            >
              <span className="font-serif text-base font-bold text-sumi">
                Per Topik Lintas Bab
              </span>
              <p className="mt-1 text-xs text-nezumi">
                Latihan khusus Partikel, Verba, atau Kata Sifat dari semua bab.
              </p>
            </button>
          </div>
        </section>

        {/* 2. Detail Cakupan */}
        {scope === "chapters" ? (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-sumi">
                2. Centang Bab yang Diujikan
              </h2>
              <button
                type="button"
                onClick={selectAllAvailableChapters}
                className="text-xs font-semibold text-shu hover:underline"
              >
                Pilih Semua Bab Tersedia ({availableLessons.length})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {availableLessons.map((lesson) => {
                const checked = selectedChapters.includes(lesson.chapter);
                return (
                  <button
                    key={lesson.chapter}
                    type="button"
                    onClick={() => toggleChapter(lesson.chapter)}
                    className={cn(
                      "flex items-start gap-3 rounded-[6px] border p-3.5 text-left transition-all",
                      checked
                        ? "border-2 border-shu bg-washi shadow-paper"
                        : "border-hai bg-washi/60 hover:border-sumi"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border",
                        checked
                          ? "border-shu bg-shu text-kinari"
                          : "border-hai bg-kinari"
                      )}
                    >
                      {checked ? <Check className="h-3.5 w-3.5" /> : null}
                    </div>
                    <div>
                      <span className="font-mono text-xs font-bold text-shu">
                        Bab {lesson.chapter}
                      </span>
                      <p className="font-serif text-sm font-bold text-sumi">
                        {lesson.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
            {errors.chapters ? (
              <p className="text-xs text-benicha">
                {String(errors.chapters.message ?? "Pilih minimal 1 bab.")}
              </p>
            ) : null}
          </section>
        ) : (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-shu" />
              <h2 className="font-serif text-lg font-bold text-sumi">
                2. Pilih Topik Fokus
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {TOPIC_OPTIONS.map((opt) => {
                const active = selectedTopic === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setValue("topic", opt.value, { shouldValidate: true })
                    }
                    className={cn(
                      "flex flex-col justify-between rounded-[6px] border p-4 text-left transition-all",
                      active
                        ? "border-2 border-shu bg-washi shadow-paper"
                        : "border-hai bg-washi/60 hover:border-sumi"
                    )}
                  >
                    <div>
                      <span className="font-serif text-base font-bold text-sumi">
                        {opt.title}
                      </span>
                      <p
                        lang="ja"
                        className="mt-1 font-serif text-xs text-shu"
                      >
                        {opt.jp}
                      </p>
                    </div>
                    <p className="mt-2 text-xs text-nezumi">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {errors.root ? (
          <p className="text-xs text-benicha">{errors.root.message}</p>
        ) : null}

        {/* 3. Jumlah Soal */}
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-bold text-sumi">
            3. Jumlah Soal
          </h2>
          <div className="grid max-w-md grid-cols-3 gap-3">
            {COUNT_OPTIONS.map((cnt) => {
              const active = selectedCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() =>
                    setValue("count", cnt, { shouldValidate: true })
                  }
                  className={cn(
                    "flex flex-col items-center justify-center rounded-[6px] border py-3.5 transition-all",
                    active
                      ? "border-2 border-shu bg-washi font-bold text-shu shadow-paper"
                      : "border-hai bg-washi/60 text-sumi hover:border-sumi"
                  )}
                >
                  <span className="font-mono text-xl">{cnt}</span>
                  <span className="text-[11px] text-nezumi">Soal</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Submit */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-hai pt-6 sm:flex-row">
          <p className="text-xs text-nezumi">
            Soal konjugasi otomatis mengubah ketikan romaji menjadi Hiragana
            secara langsung (live).
          </p>

          <Button
            type="submit"
            disabled={createQuizMutation.isPending}
            className="w-full sm:w-auto"
          >
            {createQuizMutation.isPending
              ? "Menyiapkan Soal..."
              : "Mulai Tes Tata Bahasa →"}
          </Button>
        </div>
      </form>
    </div>
  );
}
