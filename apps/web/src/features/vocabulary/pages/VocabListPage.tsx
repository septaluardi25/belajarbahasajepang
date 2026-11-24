import { ArrowRight, BookMarked, Layers } from "lucide-react";
import { Link } from "react-router";

import { LoadingState } from "../../../components/common/LoadingState";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { useGrammarLessons } from "../../grammar/api/grammar.api";

export default function VocabListPage() {
  const { data, isLoading, isError } = useGrammarLessons();

  if (isLoading) {
    return <LoadingState label="Memuat daftar bab kosakata N5..." />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-[6px] border border-benicha bg-kinari p-6 text-sm text-benicha">
        Gagal memuat daftar bab kosakata.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-hai pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Fitur 5 • <span lang="ja">語彙リスト</span> (Kotoba N5)
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Kosakata Dasar N5 per Bab (Bab 1–25)
          </h1>
          <p className="mt-1 text-sm text-nezumi">
            650+ kosakata inti selaras dengan urutan Minna no Nihongo I.
            Tambahkan bab pilihan ke deck hafalan SRS harian Anda.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/hafalan">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Layers className="h-4 w-4 text-shu" />
              <span>Buka Hafalan SRS</span>
            </Button>
          </Link>
          <HankoStamp character="語" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.lessons.map((lesson) => (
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
    </div>
  );
}
