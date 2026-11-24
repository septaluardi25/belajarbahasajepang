import { zodResolver } from "@hookform/resolvers/zod";
import {
  type KanaQuizConfigInput,
  kanaQuizConfigSchema,
} from "@samido/shared";
import { BookCheck, Keyboard, Layers, Sparkles } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useQuizStore } from "../../../stores/quiz.store";
import { useCreateQuiz } from "../api/quizzes.api";

const MODE_OPTIONS: Array<{
  value: KanaQuizConfigInput["mode"];
  title: string;
  jp: string;
  desc: string;
}> = [
  {
    value: "hiragana",
    title: "Hiragana",
    jp: "平仮名",
    desc: "Kosakata asli bahasa Jepang dalam aksara Hiragana.",
  },
  {
    value: "katakana",
    title: "Katakana",
    jp: "片仮名",
    desc: "Kata serapan & istilah modern dalam aksara Katakana.",
  },
  {
    value: "mixed",
    title: "Campuran",
    jp: "混合 (50/50)",
    desc: "Kombinasi seimbang ±50% Hiragana dan ±50% Katakana.",
  },
];

const LEVEL_OPTIONS: Array<{
  value: KanaQuizConfigInput["level"];
  title: string;
  examples: string;
  desc: string;
}> = [
  {
    value: 1,
    title: "Level 1 — Gojūon Dasar",
    examples: "いぬ • さくら • カメラ",
    desc: "Huruf dasar Gojūon, kata pendek 2–3 suku kata.",
  },
  {
    value: 2,
    title: "Level 2 — + Dakuten & Handakuten",
    examples: "かぞく • しんぶん • テレビ",
    desc: "Menambahkan bunyi bersuara (゛) dan bunyi P (゜).",
  },
  {
    value: 3,
    title: "Level 3 — + Yōon & Sokuon (っ/ッ)",
    examples: "きっぷ • しゃしん • キャンプ",
    desc: "Menambahkan gabungan ゃ/ゅ/ょ kecil dan konsonan ganda.",
  },
  {
    value: 4,
    title: "Level 4 — + Vokal Panjang & Kata Panjang",
    examples: "とうきょう • りゅうがくせい • コーヒー",
    desc: "Menambahkan vokal panjang (おう/ー) dan kata 4+ huruf.",
  },
];

const COUNT_OPTIONS: Array<KanaQuizConfigInput["count"]> = [10, 20, 30];

const ANSWER_TYPE_OPTIONS: Array<{
  value: KanaQuizConfigInput["answerType"];
  title: string;
  desc: string;
}> = [
  {
    value: "mcq",
    title: "Pilihan Ganda",
    desc: "Pilih 1 dari 4 bacaan romaji (tombol angka 1–4).",
  },
  {
    value: "typing",
    title: "Ketik Romaji",
    desc: "Ketik bacaan romaji langsung dengan penilaian toleran.",
  },
  {
    value: "mixed",
    title: "Campuran",
    desc: "Bergantian antara soal pilihan ganda dan ketik romaji.",
  },
];

export default function KanaQuizSetupPage() {
  const navigate = useNavigate();
  const setSessionId = useQuizStore((s) => s.setSessionId);
  const createQuizMutation = useCreateQuiz();

  const {
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<KanaQuizConfigInput>({
    resolver: zodResolver(kanaQuizConfigSchema),
    defaultValues: {
      mode: "hiragana",
      level: 1,
      count: 10,
      answerType: "mixed",
    },
  });

  const selectedMode = useWatch({ control, name: "mode" });
  const selectedLevel = useWatch({ control, name: "level" });
  const selectedCount = useWatch({ control, name: "count" });
  const selectedAnswerType = useWatch({ control, name: "answerType" });

  const onSubmit = async (values: KanaQuizConfigInput) => {
    try {
      const created = await createQuizMutation.mutateAsync({
        kind: "kana",
        config: values,
      });
      setSessionId(created.sessionId);
      void navigate(`/tes/kana/${created.sessionId}`);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal membuat sesi tes Kana. Silakan coba lagi."
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Editorial Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 2 • 仮名読解テスト
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Tes Membaca Kata Gabungan Kana
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Uji kecepatan dan ketepatan membaca kata utuh dalam Hiragana dan
            Katakana. Mendukung penuh navigasi keyboard.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/riwayat"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-hai bg-kinari px-3 py-2 text-xs font-medium text-sumi transition-colors hover:border-shu hover:text-shu"
          >
            <BookCheck className="h-3.5 w-3.5 text-shu" />
            <span>Riwayat Skor</span>
          </Link>
          <HankoStamp character="試" />
        </div>
      </header>

      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="space-y-8 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:p-8"
      >
        {/* 1. Pilih Mode Aksara */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-lg font-bold text-sumi">
              1. Pilih Mode Aksara
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {MODE_OPTIONS.map((opt) => {
              const active = selectedMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setValue("mode", opt.value, { shouldValidate: true })
                  }
                  className={cn(
                    "flex flex-col justify-between rounded-[6px] border p-4 text-left transition-all",
                    active
                      ? "border-2 border-shu bg-washi shadow-paper"
                      : "border-hai bg-washi/60 hover:border-sumi"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-base font-bold text-sumi">
                      {opt.title}
                    </span>
                    <span
                      lang="ja"
                      className="rounded-[2px] border border-hai bg-kinari px-2 py-0.5 font-serif text-xs text-shu"
                    >
                      {opt.jp}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-nezumi">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
          {errors.mode ? (
            <p className="text-xs text-benicha">{errors.mode.message}</p>
          ) : null}
        </section>

        {/* 2. Pilih Level Kesulitan (1-4) */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-shu" />
            <h2 className="font-serif text-lg font-bold text-sumi">
              2. Pilih Level Kata (Level 1–4)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {LEVEL_OPTIONS.map((opt) => {
              const active = selectedLevel === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setValue("level", opt.value, { shouldValidate: true })
                  }
                  className={cn(
                    "flex flex-col justify-between rounded-[6px] border p-4 text-left transition-all",
                    active
                      ? "border-2 border-shu bg-washi shadow-paper"
                      : "border-hai bg-washi/60 hover:border-sumi"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-base font-bold text-sumi">
                        {opt.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-nezumi">{opt.desc}</p>
                  </div>
                  <div
                    lang="ja"
                    className="mt-3 rounded-[4px] border border-hai bg-kinari px-2.5 py-1 font-serif text-xs text-sumi"
                  >
                    Contoh: {opt.examples}
                  </div>
                </button>
              );
            })}
          </div>
          {errors.level ? (
            <p className="text-xs text-benicha">{errors.level.message}</p>
          ) : null}
        </section>

        {/* 3. Jumlah Soal & 4. Tipe Jawaban */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <section className="space-y-3 md:col-span-4">
            <h2 className="font-serif text-lg font-bold text-sumi">
              3. Jumlah Soal
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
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

          <section className="space-y-3 md:col-span-8">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-shu" />
              <h2 className="font-serif text-lg font-bold text-sumi">
                4. Tipe Jawaban
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {ANSWER_TYPE_OPTIONS.map((opt) => {
                const active = selectedAnswerType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setValue("answerType", opt.value, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex flex-col justify-between rounded-[6px] border p-3.5 text-left transition-all",
                      active
                        ? "border-2 border-shu bg-washi shadow-paper"
                        : "border-hai bg-washi/60 hover:border-sumi"
                    )}
                  >
                    <span className="font-serif text-sm font-bold text-sumi">
                      {opt.title}
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-nezumi">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Action */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-hai pt-6 sm:flex-row">
          <div className="text-xs text-nezumi">
            Pintasan keyboard:{" "}
            <kbd className="rounded-[2px] border border-hai bg-washi px-1.5 py-0.5 font-mono text-sumi">
              1–4
            </kbd>{" "}
            untuk pilihan ganda,{" "}
            <kbd className="rounded-[2px] border border-hai bg-washi px-1.5 py-0.5 font-mono text-sumi">
              Enter
            </kbd>{" "}
            untuk mengirim & lanjut soal berikutnya.
          </div>

          <Button
            type="submit"
            disabled={createQuizMutation.isPending}
            className="w-full sm:w-auto"
          >
            {createQuizMutation.isPending
              ? "Menyiapkan Lembar Soal..."
              : "Mulai Sesi Tes Kana →"}
          </Button>
        </div>
      </form>
    </div>
  );
}
