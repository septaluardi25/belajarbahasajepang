import type { ThematicGroup } from "@samido/shared";
import {
  ArrowRight,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  Layers,
} from "lucide-react";
import * as React from "react";
import { Link, useSearchParams } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useGrammarLessons } from "../../grammar/api/grammar.api";
import { useThematicLessons } from "../../srs/api/vocab-kanji-srs.api";
import {
  THEMATIC_GROUP_LABELS,
  THEMATIC_GROUP_TABS,
} from "../constants/thematic-groups";

export default function VocabListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "tematik" ? "tematik" : "bab";
  const [selectedGroup, setSelectedGroup] = React.useState<
    "all" | ThematicGroup
  >("all");

  const grammarQuery = useGrammarLessons();
  const thematicQuery = useThematicLessons(
    selectedGroup === "all" ? undefined : selectedGroup,
  );

  const handleTabChange = (tab: "bab" | "tematik") => {
    const next = new URLSearchParams(searchParams);
    if (tab === "tematik") {
      next.set("tab", "tematik");
    } else {
      next.delete("tab");
    }
    setSearchParams(next, { replace: true });
  };

  const isLoading =
    activeTab === "bab" ? grammarQuery.isLoading : thematicQuery.isLoading;

  if (isLoading) {
    return (
      <LoadingState
        label={
          activeTab === "bab"
            ? "Memuat daftar bab kosakata N5..."
            : "Memuat modul pelajaran tematik..."
        }
      />
    );
  }

  if (activeTab === "bab" && (grammarQuery.isError || !grammarQuery.data)) {
    return (
      <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Gagal memuat daftar bab kosakata.
      </div>
    );
  }

  if (
    activeTab === "tematik" &&
    (thematicQuery.isError || !thematicQuery.data)
  ) {
    return (
      <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Gagal memuat daftar pelajaran tematik.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 5 • <span lang="ja">語彙・主題別</span> (Kosakata &amp; Tematik N5)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            {activeTab === "bab"
              ? "Kosakata Dasar N5 per Bab (Bab 1–25)"
              : "Pelajaran Tematik & Referensi Harian N5"}
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            {activeTab === "bab"
              ? "650+ kosakata inti selaras dengan urutan Minna no Nihongo I. Tambahkan bab pilihan ke deck hafalan SRS harian Anda."
              : "13 modul tematik terkelompok (hari, bulan, tanggal, jam, minggu ini/depan, warna, keluarga, angka, arah & sapaan) — lengkap dengan audio dan integrasi SRS."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/hafalan">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Layers className="h-4 w-4 text-shu" />
              <span>Buka Hafalan SRS</span>
            </Button>
          </Link>
          <HankoStamp character={activeTab === "bab" ? "語" : "題"} />
        </div>
      </header>

      {/* 2-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Mode tampilan kosakata"
        className="flex flex-wrap gap-2 border-b border-hai pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bab"}
          onClick={() => handleTabChange("bab")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[4px] border px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "bab"
              ? "border-sumi bg-sumi text-washi"
              : "border-hai bg-kinari text-sumi hover:border-sumi",
          )}
        >
          <BookMarked className="h-4 w-4" aria-hidden="true" />
          <span>Per Bab (1–25)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tematik"}
          onClick={() => handleTabChange("tematik")}
          className={cn(
            "inline-flex items-center gap-2 rounded-[4px] border px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "tematik"
              ? "border-sumi bg-sumi text-washi"
              : "border-hai bg-kinari text-sumi hover:border-sumi",
          )}
        >
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          <span>Pelajaran Tematik (13 Modul)</span>
        </button>
      </div>

      {activeTab === "bab" && grammarQuery.data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grammarQuery.data.lessons.map((lesson) => (
            <Link
              key={lesson.chapter}
              to={`/kosakata/${lesson.chapter}`}
              className="group flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5 transition-all hover:border-sumi hover:shadow-paper"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="shu">Bab {lesson.chapter}</Badge>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-nezumi">
                    <BookMarked className="h-3 w-3" /> 26 Kata
                  </span>
                </div>
                <h2 className="font-serif text-base font-bold text-sumi group-hover:text-shu">
                  {lesson.title}
                </h2>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-hai pt-3 text-xs font-semibold text-shu">
                <span>Lihat Daftar Kosakata</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {activeTab === "tematik" && thematicQuery.data ? (
        <div className="space-y-6">
          {/* Group Filter + Progress Bar */}
          <div className="flex flex-col gap-3 rounded-[6px] border border-hai bg-kinari p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {THEMATIC_GROUP_TABS.map((tab) => {
                const active = selectedGroup === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedGroup(tab.key)}
                    className={cn(
                      "rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-shu bg-shu text-washi"
                        : "border-hai bg-washi text-sumi hover:border-sumi",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-nezumi">
              <CheckCircle2
                className="h-4 w-4 text-matcha"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                <strong className="text-sumi">
                  {thematicQuery.data.completedCount} /{" "}
                  {thematicQuery.data.totalCount}
                </strong>{" "}
                Modul Selesai
              </span>
            </div>
          </div>

          {/* 13 Thematic Module Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {thematicQuery.data.items.map((lesson) => (
              <Link
                key={lesson.slug}
                to={`/kosakata/tematik/${lesson.slug}`}
                className="group flex flex-col justify-between rounded-[6px] border border-hai bg-kinari p-5 transition-all hover:border-sumi hover:shadow-paper"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {THEMATIC_GROUP_LABELS[lesson.groupKey]}
                      </Badge>
                      {lesson.isCompleted ? (
                        <Badge variant="matcha">Selesai</Badge>
                      ) : null}
                      {lesson.inSrsDeck ? (
                        <Badge variant="kincha">Di SRS</Badge>
                      ) : null}
                    </div>
                    <span
                      lang="ja"
                      className="shrink-0 rounded-[4px] border border-hai bg-washi px-2 py-0.5 font-serif text-base font-bold text-shu"
                    >
                      {lesson.jpTitle}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-serif text-base font-bold text-sumi group-hover:text-shu">
                      {lesson.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-nezumi">
                      {lesson.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-hai pt-3 text-xs">
                  <span className="font-mono text-[11px] text-nezumi tabular-nums">
                    {lesson.itemCount} entri
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-shu">
                    <span>Pelajari Modul</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
