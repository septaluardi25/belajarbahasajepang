import type { KanjiGroup } from "@samido/shared";
import { BookOpen, HelpCircle, Layers, Plus } from "lucide-react";
import * as React from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useAuthStore } from "../../../stores/auth.store";
import {
  useAddSrsDeck,
  useKanjiList,
} from "../../srs/api/vocab-kanji-srs.api";

const GROUP_META: Array<{ key: "all" | KanjiGroup; label: string; jp: string }> = [
  { key: "all", label: "Semua (100)", jp: "全部" },
  { key: "angka", label: "Angka", jp: "数字" },
  { key: "waktu", label: "Waktu", jp: "時間" },
  { key: "orang_tubuh", label: "Orang & Tubuh", jp: "人・体" },
  { key: "alam", label: "Alam", jp: "自然" },
  { key: "arah_tempat", label: "Arah & Tempat", jp: "場所" },
  { key: "verba_dasar", label: "Verba Dasar", jp: "動詞" },
  { key: "sifat_dasar", label: "Kata Sifat", jp: "形容詞" },
];

export default function KanjiListPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [activeGroup, setActiveGroup] = React.useState<"all" | KanjiGroup>("all");

  const { data, isLoading, isError } = useKanjiList(
    activeGroup === "all" ? undefined : activeGroup
  );
  const addDeckMutation = useAddSrsDeck();

  const handleAddGroupToSrs = async () => {
    if (activeGroup === "all") return;
    if (!user) {
      void navigate("/masuk?next=/kanji");
      return;
    }
    try {
      const res = await addDeckMutation.mutateAsync({
        source: "kanji_group",
        ref: activeGroup,
      });
      if (res.addedCount > 0) {
        toast.success(
          `${res.addedCount} kartu kanji kelompok "${activeGroup}" ditambahkan ke Hafalan SRS!`
        );
      } else {
        toast.info("Seluruh kanji kelompok ini sudah ada di deck SRS Anda.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menambahkan kanji ke SRS."
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 5 • <span lang="ja">基礎漢字</span> (100 Kanji JLPT N5)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Katalog Kanji Dasar N5 & Animasi Urutan Goresan
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            Dikelompokkan dalam 7 tema bertahap lengkap dengan bacaan Onyomi,
            Kunyomi, contoh kata, dan urutan goresan KanjiVG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/kanji/onyomi-kunyomi">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <HelpCircle className="h-4 w-4 text-shu" />
              <span>Apa itu Onyomi & Kunyomi?</span>
            </Button>
          </Link>
          <Link to="/hafalan">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Layers className="h-4 w-4 text-shu" />
              <span>Hafalan SRS</span>
            </Button>
          </Link>
          <HankoStamp character="漢" />
        </div>
      </header>

      {/* Concept Explainer Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[6px] border border-hai bg-kinari p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-shu" />
          <div className="text-xs leading-relaxed text-sumi">
            <strong className="font-serif text-sm">
              Baru mulai belajar Kanji?
            </strong>{" "}
            Pahami terlebih dahulu mengapa satu huruf kanji seperti{" "}
            <span lang="ja" className="font-serif font-bold">
              日
            </span>{" "}
            bisa dibaca <em>nichi</em> (Onyomi) sekaligus <em>hi</em> (Kunyomi).
          </div>
        </div>
        <Link
          to="/kanji/onyomi-kunyomi"
          className="shrink-0 text-xs font-bold text-shu hover:underline"
        >
          Baca Panduan Onyomi & Kunyomi →
        </Link>
      </div>

      {/* Group Filter Tabs + Add to SRS CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {GROUP_META.map((grp) => (
            <button
              key={grp.key}
              type="button"
              onClick={() => setActiveGroup(grp.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors",
                activeGroup === grp.key
                  ? "border-shu bg-shu text-kinari"
                  : "border-hai bg-kinari text-sumi hover:border-sumi"
              )}
            >
              <span>{grp.label}</span>
              <span lang="ja" className="font-serif opacity-80">
                {grp.jp}
              </span>
            </button>
          ))}
        </div>

        {activeGroup !== "all" ? (
          <Button
            type="button"
            size="sm"
            onClick={() => void handleAddGroupToSrs()}
            disabled={addDeckMutation.isPending}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {addDeckMutation.isPending
                ? "Menambahkan..."
                : "Tambahkan Kelompok ke SRS"}
            </span>
          </Button>
        ) : null}
      </div>

      {/* Kanji Grid */}
      {isLoading ? (
        <LoadingState label="Memuat katalog 100 Kanji N5..." />
      ) : isError || !data ? (
        <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
          Gagal memuat data kanji.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {data.items.map((item) => (
            <Link
              key={item.id}
              to={`/kanji/${encodeURIComponent(item.character)}`}
              className="group flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-4 transition-all hover:border-sumi hover:shadow-paper"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-[10px] text-nezumi">
                  {item.strokeCount} goresan
                </span>
                <span className="rounded-[2px] border border-hai bg-washi px-1.5 py-0.5 font-mono text-[10px] text-nezumi">
                  N5
                </span>
              </div>

              <div className="my-3 text-center">
                <span
                  lang="ja"
                  className="font-serif text-5xl font-medium text-sumi transition-colors group-hover:text-shu"
                >
                  {item.character}
                </span>
              </div>

              <div className="space-y-1 border-t border-hai pt-2.5 text-center">
                <p className="truncate text-xs font-bold text-sumi">
                  {item.meaningId}
                </p>
                <p lang="ja" className="truncate font-serif text-[11px] text-nezumi">
                  {item.onyomi[0] ?? "—"} · {item.kunyomi[0] ?? "—"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
