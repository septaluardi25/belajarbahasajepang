import { PageHeader } from "../../../components/common/PageHeader";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card";

export default function AttributionPage() {
  return (
    <div className="w-full">
      <PageHeader
        chapterBadge="付録"
        eyebrow="Lisensi & Sumber Terbuka"
        title="Atribusi & Lisensi Data Bahasa Jepang"
        description="Samido menghormati karya komunitas akademik dan proyek sumber terbuka bahasa Jepang."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>1. KanjiVG (Urutan Goresan Kanji &amp; Kana)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-nezumi">
            <p className="mt-0">
              Data vektor SVG urutan goresan kanji menggunakan{" "}
              <strong className="text-sumi">KanjiVG</strong> oleh{" "}
              <strong className="text-sumi">Ulrich Apel</strong>.
            </p>
            <p className="mb-0">
              Lisensi:{" "}
              <strong className="text-sumi">
                Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA
                3.0)
              </strong>
              .
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. KANJIDIC2 / EDRDG (Referensi Bacaan Kanji)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-nezumi">
            <p className="mt-0">
              Referensi bacaan Onyomi, Kunyomi, dan jumlah goresan kanji N5
              merujuk pada proyek <strong className="text-sumi">KANJIDIC2</strong>{" "}
              oleh{" "}
              <strong className="text-sumi">
                Electronic Dictionary Research and Development Group (EDRDG)
              </strong>
              .
            </p>
            <p className="mb-0">
              Lisensi:{" "}
              <strong className="text-sumi">
                Creative Commons Attribution-ShareAlike 4.0 International (CC
                BY-SA 4.0)
              </strong>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
