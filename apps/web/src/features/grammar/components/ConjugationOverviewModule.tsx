import { AlertTriangle, BookOpen, Layers } from "lucide-react";
import { Link } from "react-router";

import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { Badge } from "../../../components/ui/badge";

const VERB_GROUPS = [
  {
    group: "Grup I (Godan / 五段)",
    rule: "Bunyi sebelum ます berakhiran vokal -i (い・ち・り・み・び・に・き・ぎ・し).",
    masu: "{書|か}きます",
    te: "{書|か}いて",
    nai: "{書|か}かない",
    dict: "{書|か}く",
    ta: "{書|か}いた",
    note: "Pengecualian wajib hafal: {行|い}きます → {行|い}って / {行|い}った; verba -iru/-eru khusus Grup I: {帰|かえ}る, {切|き}る, {入|はい}る, {知|し}る, {要|い}る, {走|はし}る.",
    chapter: 14,
  },
  {
    group: "Grup II (Ichidan / 一段)",
    rule: "Umumnya berakhiran bunyi -e sebelum ます (たべます, ねます) + beberapa -i (みます, おきます, かります).",
    masu: "{食|た}べます",
    te: "{食|た}べて",
    nai: "{食|た}べない",
    dict: "{食|た}べる",
    ta: "{食|た}べた",
    note: "Paling mudah dikonjugasikan: cukup buang ます lalu tempelkan て / ない / る / た.",
    chapter: 14,
  },
  {
    group: "Grup III (Tidak Beraturan)",
    rule: "Hanya 2 kata kerja dasar beserta turunannya: します (melakukan) dan {来|き}ます (datang).",
    masu: "{来|き}ます / します",
    te: "{来|き}て / して",
    nai: "{来|こ}ない / しない",
    dict: "{来|く}る / する",
    ta: "{来|き}た / した",
    note: "Perhatikan perubahan bunyi pada {来|く}る: き (ます/て/た) → こ (ない) → く (kamus).",
    chapter: 17,
  },
];

const ADJECTIVE_QUADRANTS = [
  {
    kind: "Kata Sifat-i Reguler (い形容詞)",
    sample: "{高|たか}い (mahal / tinggi)",
    presentPos: "{高|たか}いです",
    presentNeg: "{高|たか}くないです",
    pastPos: "{高|たか}かったです",
    pastNeg: "{高|たか}くなかったです",
    chapter: 8,
  },
  {
    kind: "Kata Sifat-i Pengecualian",
    sample: "いい / {良|よ}い (baik / bagus)",
    presentPos: "いいです",
    presentNeg: "よくないです",
    pastPos: "よかったです",
    pastNeg: "よくなかったです",
    chapter: 12,
  },
  {
    kind: "Kata Sifat-na (な形容詞)",
    sample: "{静|しず}か (tenang) · きれい (indah)",
    presentPos: "{静|しず}かです",
    presentNeg: "{静|しず}かじゃありません",
    pastPos: "{静|しず}かでした",
    pastNeg: "{静|しず}かじゃありませんでした",
    chapter: 8,
  },
];

export function ConjugationOverviewModule() {
  return (
    <section className="min-w-0 space-y-6">
      {/* Master Table 1: 3 Golongan Verba */}
      <div className="min-w-0 space-y-4 rounded-[6px] border border-hai bg-kinari p-4 shadow-paper sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hai pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-shu">
              Rangkuman Induk • <span lang="ja">動詞の活用</span>
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-sumi">
              Peta 3 Golongan Kata Kerja &amp; 5 Bentuk Inti N5
            </h2>
            <p className="mt-1 text-xs text-nezumi">
              Kenali golongan kata kerja terlebih dahulu sebelum mengubahnya ke
              bentuk sopan, sambung (<span lang="ja">て</span>), negatif biasa (
              <span lang="ja">ない</span>), kamus (<span lang="ja">辞書形</span>),
              atau lampau (<span lang="ja">た</span>).
            </p>
          </div>
          <Link
            to="/tata-bahasa/14"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-shu hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Detail Bab 14 →</span>
          </Link>
        </div>

        <div className="space-y-4">
          {VERB_GROUPS.map((vg) => (
            <div
              key={vg.group}
              className="overflow-hidden rounded-[6px] border border-hai bg-washi"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hai bg-kinari/70 px-3.5 py-2.5 sm:px-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge variant="kincha">{vg.group}</Badge>
                  <span className="text-xs text-nezumi">{vg.rule}</span>
                </div>
                <Link
                  to={`/tata-bahasa/${vg.chapter}`}
                  className="shrink-0 text-xs font-semibold text-shu hover:underline"
                >
                  Bab {vg.chapter}
                </Link>
              </div>

              <div className="grid grid-cols-2 divide-y divide-hai sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                {[
                  { label: "Bentuk ます", val: vg.masu },
                  { label: "Bentuk て", val: vg.te },
                  { label: "Bentuk ない", val: vg.nai },
                  { label: "Kamus (辞書形)", val: vg.dict },
                  { label: "Lampau (た)", val: vg.ta },
                ].map((col) => (
                  <div key={col.label} className="min-w-0 px-3 py-2.5 sm:px-3.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-nezumi">
                      {col.label}
                    </span>
                    <span className="mt-0.5 block break-words font-serif text-sm font-bold text-sumi sm:text-base">
                      <FuriganaText text={col.val} />
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-hai bg-kinari/40 px-4 py-2 text-xs text-sumi/90">
                <FuriganaText text={vg.note} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Master Table 2: 4 Kuadran Kata Sifat */}
      <div className="min-w-0 space-y-4 rounded-[6px] border border-hai bg-kinari p-4 shadow-paper sm:p-6">
        <div className="flex items-start gap-2 border-b border-hai pb-3">
          <Layers className="mt-0.5 h-5 w-5 shrink-0 text-shu" />
          <div className="min-w-0">
            <h2 className="font-serif text-lg font-bold text-sumi sm:text-xl">
              Tabel 4 Kuadran Kata Sifat (
              <span lang="ja">い形容詞</span> vs <span lang="ja">な形容詞</span>)
            </h2>
            <p className="text-xs text-nezumi">
              Perhatikan perbedaan pola perubahan antara Kata Sifat-i (termasuk
              pengecualian <span lang="ja">いい</span>) dan Kata Sifat-na.
            </p>
          </div>
        </div>

        {/* Mobile Stacked Cards (< sm) */}
        <div className="space-y-3 sm:hidden">
          {ADJECTIVE_QUADRANTS.map((row) => (
            <div
              key={row.kind}
              className="overflow-hidden rounded-[6px] border border-hai bg-washi"
            >
              <div className="border-b border-hai bg-kinari/70 px-3.5 py-2.5">
                <span className="block text-xs font-bold text-sumi">
                  {row.kind}
                </span>
                <span className="font-serif text-xs text-nezumi">
                  <FuriganaText text={row.sample} />
                </span>
              </div>
              <div className="grid grid-cols-2 divide-x divide-y divide-hai">
                <div className="min-w-0 px-3 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-nezumi">
                    Sekarang (+)
                  </span>
                  <span className="mt-0.5 block break-words font-serif text-sm font-medium text-sumi">
                    <FuriganaText text={row.presentPos} />
                  </span>
                </div>
                <div className="min-w-0 px-3 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-nezumi">
                    Sekarang (−)
                  </span>
                  <span className="mt-0.5 block break-words font-serif text-sm font-medium text-shu">
                    <FuriganaText text={row.presentNeg} />
                  </span>
                </div>
                <div className="min-w-0 px-3 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-nezumi">
                    Lampau (+)
                  </span>
                  <span className="mt-0.5 block break-words font-serif text-sm font-medium text-matcha">
                    <FuriganaText text={row.pastPos} />
                  </span>
                </div>
                <div className="min-w-0 px-3 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-nezumi">
                    Lampau (−)
                  </span>
                  <span className="mt-0.5 block break-words font-serif text-sm font-medium text-sumi">
                    <FuriganaText text={row.pastNeg} />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet/Desktop Table (>= sm) */}
        <div className="hidden overflow-x-auto rounded-[6px] border border-hai bg-washi sm:block">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead className="border-b border-hai bg-kinari text-[11px] uppercase tracking-wider text-nezumi">
              <tr>
                <th className="px-3.5 py-2.5">Jenis &amp; Contoh</th>
                <th className="px-3.5 py-2.5">Sekarang (+)</th>
                <th className="px-3.5 py-2.5">Sekarang (−)</th>
                <th className="px-3.5 py-2.5">Lampau (+)</th>
                <th className="px-3.5 py-2.5">Lampau (−)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hai">
              {ADJECTIVE_QUADRANTS.map((row) => (
                <tr key={row.kind} className="hover:bg-kinari/40">
                  <td className="px-3.5 py-3">
                    <span className="block font-semibold text-sumi">
                      {row.kind}
                    </span>
                    <span className="font-serif text-xs text-nezumi">
                      <FuriganaText text={row.sample} />
                    </span>
                  </td>
                  <td className="px-3.5 py-3 font-serif text-sm font-medium text-sumi">
                    <FuriganaText text={row.presentPos} />
                  </td>
                  <td className="px-3.5 py-3 font-serif text-sm font-medium text-shu">
                    <FuriganaText text={row.presentNeg} />
                  </td>
                  <td className="px-3.5 py-3 font-serif text-sm font-medium text-matcha">
                    <FuriganaText text={row.pastPos} />
                  </td>
                  <td className="px-3.5 py-3 font-serif text-sm font-medium text-sumi">
                    <FuriganaText text={row.pastNeg} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-start gap-2.5 rounded-[4px] border border-kincha/60 bg-washi p-3.5 text-xs text-sumi">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-kincha" />
          <p className="m-0 leading-relaxed">
            <strong>Waspada Jebakan Kata Sifat-na berakhiran い:</strong>{" "}
            <span lang="ja" className="font-serif font-bold">
              きれい
            </span>{" "}
            (indah/bersih),{" "}
            <span lang="ja" className="font-serif font-bold">
              {`ゆうめい`}
            </span>{" "}
            (terkenal), dan{" "}
            <span lang="ja" className="font-serif font-bold">
              きらい
            </span>{" "}
            (tidak suka) adalah <strong>Kata Sifat-na</strong>, sehingga bentuk
            negatifnya selalu{" "}
            <span lang="ja" className="font-serif font-semibold">
              ～じゃありません
            </span>{" "}
            (bukan <span lang="ja">～くないです</span>).
          </p>
        </div>
      </div>
    </section>
  );
}
