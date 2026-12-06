import { AlertTriangle, ArrowLeft, Check, Info, Layers, Plus } from "lucide-react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

import { LoadingState } from "../../../components/common/LoadingState";
import { AudioButton } from "../../../components/japanese/AudioButton";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import {
  useAddSrsDeck,
  useVocabularyChapter,
} from "../../srs/api/vocab-kanji-srs.api";

const POS_LABELS: Record<string, string> = {
  noun: "Kata Benda",
  verb_1: "Verba I",
  verb_2: "Verba II",
  verb_3: "Verba III",
  i_adj: "KS-i",
  na_adj: "KS-na",
  adverb: "Keterangan",
  expression: "Ungkapan",
  particle: "Partikel",
};

const TRICKY_GROUP1_IRU_ERU = new Set([
  "かえります",
  "きります",
  "はいります",
  "しります",
  "いります",
  "はしります",
  "へります",
]);

function getVocabExceptionNote(
  kana: string,
  partOfSpeech: string,
): string | null {
  if (partOfSpeech === "na_adj" && kana.endsWith("い")) {
    return "Pengecualian: Kata Sifat-na meski berakhiran い (negatif: ～じゃありません)";
  }
  if (partOfSpeech === "verb_1" && TRICKY_GROUP1_IRU_ERU.has(kana)) {
    return "Pengecualian: Verba Grup I meski berakhiran -iru/-eru (bentuk て: ～って)";
  }
  return null;
}

export default function VocabChapterPage() {
  const { bab } = useParams<{ bab: string }>();
  const chapter = Number(bab);

  const { data, isLoading, isError } = useVocabularyChapter(chapter);
  const addDeckMutation = useAddSrsDeck();

  if (isLoading) {
    return <LoadingState label={`Memuat kosakata Bab ${bab}...`} />;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6">
        <p className="text-sm text-benicha">
          Kosakata untuk bab tersebut tidak ditemukan.
        </p>
        <Link
          to="/kosakata"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-shu hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Bab Kosakata
        </Link>
      </div>
    );
  }

  const handleAddToSrs = async () => {
    try {
      const res = await addDeckMutation.mutateAsync({
        source: "lesson",
        ref: String(data.lesson),
      });
      if (res.addedCount > 0) {
        toast.success(
          `${res.addedCount} kartu kosakata Bab ${data.lesson} ditambahkan ke antrean Hafalan SRS!`
        );
      } else {
        toast.info(`Seluruh kosakata Bab ${data.lesson} sudah ada di deck SRS Anda.`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menambahkan ke SRS."
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hai pb-4">
        <Link
          to="/kosakata"
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Bab Kosakata</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link to={`/tata-bahasa/${data.lesson}`}>
            <Button variant="secondary" size="sm">
              Baca Tata Bahasa Bab {data.lesson}
            </Button>
          </Link>
          <Link to="/hafalan">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Layers className="h-3.5 w-3.5 text-shu" />
              <span>Hafalan SRS</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Header & SRS Action */}
      <header className="flex flex-col justify-between gap-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:flex-row sm:items-center">
        <div>
          <Badge variant="shu">Kosakata Bab {data.lesson}</Badge>
          <h1 className="mt-2 font-serif text-2xl font-bold text-sumi">
            Daftar {data.items.length} Kosakata Inti Bab {data.lesson}
          </h1>
          <p className="mt-1 text-xs text-nezumi">
            Klik ikon suara untuk mendengarkan pelafalan bahasa Jepang (ja-JP).
          </p>
        </div>

        <Button
          type="button"
          variant={data.inSrsDeck ? "secondary" : "default"}
          onClick={() => void handleAddToSrs()}
          disabled={addDeckMutation.isPending}
          className="gap-2"
        >
          {data.inSrsDeck ? (
            <>
              <Check className="h-4 w-4 text-matcha" />
              <span>Sudah di Deck SRS</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>
                {addDeckMutation.isPending
                  ? "Menambahkan..."
                  : "Tambahkan ke Hafalan SRS"}
              </span>
            </>
          )}
        </Button>
      </header>

      {/* Legenda Kelas Kata (EXP-06) */}
      <details className="rounded-[6px] border border-hai bg-kinari px-4 py-3 text-xs text-sumi">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-sumi select-none">
          <Info className="h-3.5 w-3.5 text-shu" aria-hidden="true" />
          <span>Panduan Arti Label Kelas Kata (Verba I–III, KS-i, KS-na)</span>
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-hai pt-3 text-nezumi sm:grid-cols-2">
          <p className="m-0">
            <strong className="text-sumi">Verba I (Godan):</strong> konjugasi
            mengikuti bunyi sebelum <span lang="ja">ます</span> (mis.{" "}
            <span lang="ja">書きます → 書いて</span>).
          </p>
          <p className="m-0">
            <strong className="text-sumi">Verba II (Ichidan):</strong> cukup
            buang <span lang="ja">ます</span> lalu tambah{" "}
            <span lang="ja">て / ない / た</span>.
          </p>
          <p className="m-0">
            <strong className="text-sumi">Verba III (Tidak Beraturan):</strong>{" "}
            hanya <span lang="ja">します</span> dan <span lang="ja">来ます</span>{" "}
            beserta turunannya.
          </p>
          <p className="m-0">
            <strong className="text-sumi">KS-i vs KS-na:</strong> KS-i berubah
            jadi <span lang="ja">～くないです</span>; KS-na berubah jadi{" "}
            <span lang="ja">～じゃありません</span> &amp; memakai{" "}
            <span lang="ja">な</span> di depan kata benda.
          </p>
        </div>
      </details>

      {/* Vocabulary Table/List */}
      <div className="overflow-hidden rounded-[6px] border border-hai bg-kinari shadow-paper">
        <div className="divide-y divide-hai">
          {data.items.map((item, idx) => {
            const exceptionNote = getVocabExceptionNote(
              item.kana,
              item.partOfSpeech,
            );
            return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-washi/70 sm:px-6"
            >
              <div className="flex items-baseline gap-4">
                <span className="w-6 font-mono text-xs text-nezumi">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    {item.kanji ? (
                      <span
                        lang="ja"
                        className="font-serif text-xl font-bold text-sumi"
                      >
                        {item.kanji}
                      </span>
                    ) : null}
                    <span
                      lang="ja"
                      className={
                        item.kanji
                          ? "font-serif text-sm text-nezumi"
                          : "font-serif text-xl font-bold text-sumi"
                      }
                    >
                      {item.kana}
                    </span>
                    <span className="font-mono text-xs text-nezumi">
                      ({item.romaji})
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-sumi">
                    {item.meaningId}
                  </p>
                  {exceptionNote ? (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-shu">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{exceptionNote}</span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {exceptionNote ? (
                  <Badge variant="kincha">Pengecualian</Badge>
                ) : null}
                <Badge variant="outline">
                  {POS_LABELS[item.partOfSpeech] ?? item.partOfSpeech}
                </Badge>
                <AudioButton text={item.kana} size="sm" />
              </div>
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
