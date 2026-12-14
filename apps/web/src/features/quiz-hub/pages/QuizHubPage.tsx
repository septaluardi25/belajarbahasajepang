import { ArrowLeft, BookOpen, CheckSquare, FileText, Layers } from "lucide-react";
import { Link, useSearchParams } from "react-router";

import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { cn } from "../../../lib/utils";
import { GrammarQuizSetupForm } from "../../grammar-test/components/GrammarQuizSetupForm";
import { KanaQuizSetupForm } from "../../kana-test/components/KanaQuizSetupForm";
import { VocabQuizSetupForm } from "../../vocab-test/components/VocabQuizSetupForm";

export type QuizHubCategory = "kana" | "tata-bahasa" | "kosakata";

const CATEGORY_TABS: Array<{
  key: QuizHubCategory;
  label: string;
  jp: string;
  icon: typeof CheckSquare;
}> = [
  {
    key: "kana",
    label: "Tes Kana",
    jp: "仮名",
    icon: CheckSquare,
  },
  {
    key: "kosakata",
    label: "Tes Kosakata",
    jp: "語彙",
    icon: Layers,
  },
  {
    key: "tata-bahasa",
    label: "Tes Tata Bahasa",
    jp: "文法",
    icon: FileText,
  },
];

function parseCategory(
  raw: string | null,
  fallback: QuizHubCategory,
): QuizHubCategory {
  if (raw === "kana" || raw === "tata-bahasa" || raw === "kosakata") {
    return raw;
  }
  return fallback;
}

export default function QuizHubPage({
  initialCategory = "kana",
}: {
  initialCategory?: QuizHubCategory;
} = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = parseCategory(
    searchParams.get("kategori"),
    initialCategory,
  );

  const handleCategoryChange = (cat: QuizHubCategory) => {
    const next = new URLSearchParams(searchParams);
    next.set("kategori", cat);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/dasbor"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-nezumi hover:text-shu"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Dasbor Progres</span>
      </Link>

      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Tes &amp; Latihan • <span lang="ja">試験</span> (JLPT N5)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Tes &amp; Latihan Terpadu N5
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Pilih kategori tes di bawah untuk menguji kemampuan membaca Kana,
            hafalan Kosakata &amp; Tematik, atau pemahaman Tata Bahasa N5.
          </p>
        </div>

        <div className="hidden sm:block">
          <HankoStamp character="試" />
        </div>
      </header>

      {/* Category Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Kategori Tes N5"
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(tab.key)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-[6px] border px-4 py-3 text-left transition-colors",
                active
                  ? "border-sumi bg-sumi text-washi"
                  : "border-hai bg-kinari text-sumi hover:border-sumi",
              )}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </span>
              <span
                lang="ja"
                className={cn(
                  "font-serif text-xs",
                  active ? "text-washi/80" : "text-nezumi",
                )}
              >
                {tab.jp}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Category Setup Form */}
      {activeCategory === "kana" ? <KanaQuizSetupForm /> : null}
      {activeCategory === "kosakata" ? <VocabQuizSetupForm /> : null}
      {activeCategory === "tata-bahasa" ? <GrammarQuizSetupForm /> : null}

      <p className="flex items-center gap-1.5 text-xs text-nezumi">
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-shu" />
        <span>
          Seluruh skor dan riwayat pengerjaan tes tercatat otomatis di{" "}
          <strong>Dasbor Progres</strong>.
        </span>
      </p>
    </div>
  );
}
