import { zodResolver } from "@hookform/resolvers/zod";
import {
  type VocabQuizConfigInput,
  vocabQuizConfigSchema,
} from "@samido/shared";
import { ArrowLeftRight, Check, Layers, Sparkles } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useGrammarLessons } from "../../grammar/api/grammar.api";
import { useCreateQuiz } from "../../kana-test/api/quizzes.api";
import { useThematicLessons } from "../../srs/api/vocab-kanji-srs.api";

const COUNT_OPTIONS: Array<VocabQuizConfigInput["count"]> = [10, 15, 20];

export default function VocabQuizSetupPage({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const navigate = useNavigate();
  const lessonsQuery = useGrammarLessons();
  const thematicQuery = useThematicLessons();
  const createQuizMutation = useCreateQuiz();

  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<VocabQuizConfigInput>({
    resolver: zodResolver(vocabQuizConfigSchema),
    defaultValues: {
      scope: "chapters",
      chapters: [1, 2],
      thematicSlugs: [],
      direction: "jp_to_id",
      count: 10,
    },
  });

  const scope = useWatch({ control, name: "scope" });
  const selectedChapters = useWatch({ control, name: "chapters" }) ?? [];
  const selectedSlugs = useWatch({ control, name: "thematicSlugs" }) ?? [];
  const direction = useWatch({ control, name: "direction" });
  const selectedCount = useWatch({ control, name: "count" });

  const lessons = lessonsQuery.data?.lessons ?? [];
  const thematicLessons = thematicQuery.data?.items ?? [];

  const toggleChapter = (chapter: number) => {
    const exists = selectedChapters.includes(chapter);
    const next = exists
      ? selectedChapters.filter((c) => c !== chapter)
      : [...selectedChapters, chapter].sort((a, b) => a - b);
    setValue("chapters", next, { shouldValidate: true });
  };

  const toggleSlug = (slug: string) => {
    const exists = selectedSlugs.includes(slug);
    const next = exists
      ? selectedSlugs.filter((s) => s !== slug)
      : [...selectedSlugs, slug];
    setValue("thematicSlugs", next, { shouldValidate: true });
  };

  const onSubmit = async (values: VocabQuizConfigInput) => {
    try {
      const created = await createQuizMutation.mutateAsync({
        kind: "vocabulary",
        config: values,
      });
      void navigate(`/tes/kosakata/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal membuat sesi tes Kosakata.",
      );
    }
  };

  if (lessonsQuery.isLoading || thematicQuery.isLoading) {
    return <LoadingState label="Memuat bank kosakata N5..." />;
  }

  return (
    <div className={embedded ? "space-y-6" : "mx-auto max-w-4xl space-y-8"}>
      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-7 rounded-[6px] border border-hai bg-kinari p-5 shadow-paper sm:p-8"
      >
        {/* 1. Cakupan Kosakata: Per Bab vs Pelajaran Tematik */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-lg font-bold text-sumi">
              1. Pilih Sumber Kosakata
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setValue("scope", "chapters", { shouldValidate: true });
                if (selectedChapters.length === 0) {
                  setValue("chapters", [1, 2], { shouldValidate: true });
                }
              }}
              className={cn(
                "rounded-[6px] border p-4 text-left transition-all",
                scope === "chapters"
                  ? "border-2 border-sumi bg-washi shadow-paper"
                  : "border-hai bg-washi/60 hover:border-sumi/60",
              )}
            >
              <span className="font-serif text-base font-bold text-sumi">
                Kosakata Per Bab (Bab 1–25)
              </span>
              <p className="mt-1 text-xs text-nezumi">
                650 kosakata inti Minna no Nihongo I. Pilih satu atau beberapa
                bab sekaligus.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setValue("scope", "thematic", { shouldValidate: true });
                if (selectedSlugs.length === 0) {
                  setValue("thematicSlugs", ["nama-hari", "warna"], {
                    shouldValidate: true,
                  });
                }
              }}
              className={cn(
                "rounded-[6px] border p-4 text-left transition-all",
                scope === "thematic"
                  ? "border-2 border-sumi bg-washi shadow-paper"
                  : "border-hai bg-washi/60 hover:border-sumi/60",
              )}
            >
              <span className="font-serif text-base font-bold text-sumi">
                Pelajaran Tematik (13 Modul)
              </span>
              <p className="mt-1 text-xs text-nezumi">
                Uji hafalan nama hari, bulan, tanggal, jam, waktu relatif,
                warna, keluarga, dll.
              </p>
            </button>
          </div>
        </section>

        {/* 2. Detail Pilihan Bab / Modul Tematik */}
        {scope === "chapters" ? (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-bold text-sumi">
                2. Pilih Bab Kosakata ({selectedChapters.length} dipilih)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setValue(
                      "chapters",
                      lessons.map((l) => l.chapter),
                      { shouldValidate: true },
                    )
                  }
                  className="text-xs font-semibold text-shu hover:underline"
                >
                  Pilih Semua (25)
                </button>
                <span className="text-hai">•</span>
                <button
                  type="button"
                  onClick={() =>
                    setValue("chapters", [1], { shouldValidate: true })
                  }
                  className="text-xs text-nezumi hover:text-sumi"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {lessons.map((lesson) => {
                const checked = selectedChapters.includes(lesson.chapter);
                return (
                  <button
                    key={lesson.chapter}
                    type="button"
                    onClick={() => toggleChapter(lesson.chapter)}
                    className={cn(
                      "flex items-center justify-between rounded-[4px] border px-3 py-2 text-xs font-medium transition-colors",
                      checked
                        ? "border-sumi bg-sumi text-washi"
                        : "border-hai bg-washi text-sumi hover:border-sumi",
                    )}
                  >
                    <span>Bab {lesson.chapter}</span>
                    {checked ? <Check className="h-3.5 w-3.5" /> : null}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-bold text-sumi">
                2. Pilih Modul Tematik ({selectedSlugs.length} dipilih)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setValue(
                    "thematicSlugs",
                    thematicLessons.map((l) => l.slug),
                    { shouldValidate: true },
                  )
                }
                className="text-xs font-semibold text-shu hover:underline"
              >
                Pilih Semua (13)
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {thematicLessons.map((lesson) => {
                const checked = selectedSlugs.includes(lesson.slug);
                return (
                  <button
                    key={lesson.slug}
                    type="button"
                    onClick={() => toggleSlug(lesson.slug)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[4px] border px-3 py-2.5 text-left text-xs font-medium transition-colors",
                      checked
                        ? "border-sumi bg-sumi text-washi"
                        : "border-hai bg-washi text-sumi hover:border-sumi",
                    )}
                  >
                    <span className="truncate">
                      <span lang="ja" className="mr-1.5 font-serif">
                        {lesson.jpTitle}
                      </span>
                      {lesson.title}
                    </span>
                    {checked ? (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {errors.root?.message || errors.chapters?.message ? (
          <p className="text-xs font-medium text-benicha">
            {errors.root?.message ?? errors.chapters?.message}
          </p>
        ) : null}

        {/* 3. Arah Soal */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-base font-bold text-sumi">
              3. Arah Terjemahan
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  value: "jp_to_id",
                  label: "Jepang → Indonesia",
                  desc: "Tampilkan kata Jepang, pilih arti Bahasa Indonesia yang tepat.",
                },
                {
                  value: "id_to_jp",
                  label: "Indonesia → Jepang",
                  desc: "Tampilkan arti Indonesia, pilih kosakata Jepang yang tepat.",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setValue("direction", opt.value)}
                className={cn(
                  "rounded-[6px] border p-3.5 text-left transition-all",
                  direction === opt.value
                    ? "border-2 border-sumi bg-washi shadow-paper"
                    : "border-hai bg-washi/60 hover:border-sumi/60",
                )}
              >
                <span className="font-serif text-sm font-bold text-sumi">
                  {opt.label}
                </span>
                <p className="mt-1 text-xs text-nezumi">{opt.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* 4. Jumlah Soal */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-base font-bold text-sumi">
              4. Jumlah Soal
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {COUNT_OPTIONS.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setValue("count", cnt)}
                className={cn(
                  "rounded-[4px] border py-2.5 text-center font-mono text-sm font-bold transition-colors",
                  selectedCount === cnt
                    ? "border-sumi bg-sumi text-washi"
                    : "border-hai bg-washi text-sumi hover:border-sumi",
                )}
              >
                {cnt} Soal
              </button>
            ))}
          </div>
        </section>

        <div className="border-t border-hai pt-4">
          <Button
            type="submit"
            disabled={createQuizMutation.isPending}
            className="w-full sm:w-auto"
          >
            {createQuizMutation.isPending
              ? "Menyiapkan Soal..."
              : "Mulai Tes Kosakata →"}
          </Button>
        </div>
      </form>
    </div>
  );
}
