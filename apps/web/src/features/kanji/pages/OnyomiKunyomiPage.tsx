import { ArrowLeft, ArrowRight, BookOpen, Scale } from "lucide-react";
import { Link } from "react-router";

import { AudioButton } from "../../../components/japanese/AudioButton";
import { HankoStamp } from "../../../components/japanese/HankoStamp";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";

const EXAMPLE_PAIRS = [
  {
    kanji: "山",
    meaning: "gunung",
    onWord: "富士山 / 火山",
    onReading: "ふじさん / かざん",
    onMeaning: "Gunung Fuji / Gunung berapi (majemuk)",
    kunWord: "山",
    kunReading: "やま",
    kunMeaning: "gunung (berdiri sendiri)",
  },
  {
    kanji: "日",
    meaning: "hari, matahari",
    onWord: "日本 / 日曜日",
    onReading: "にほん / にちようび",
    onMeaning: "Jepang / Hari Minggu (majemuk)",
    kunWord: "日",
    kunReading: "ひ",
    kunMeaning: "matahari / hari (berdiri sendiri)",
  },
  {
    kanji: "食",
    meaning: "makan",
    onWord: "食堂 / 食事",
    onReading: "しょくどう / しょくじ",
    onMeaning: "kantin / bersantap (majemuk)",
    kunWord: "食べる",
    kunReading: "たべる",
    kunMeaning: "makan (diikuti okurigana べる)",
  },
  {
    kanji: "水",
    meaning: "air",
    onWord: "水曜日 / 水泳",
    onReading: "すいようび / すいえい",
    onMeaning: "Hari Rabu / berenang (majemuk)",
    kunWord: "水",
    kunReading: "みず",
    kunMeaning: "air (berdiri sendiri)",
  },
  {
    kanji: "新",
    meaning: "baru",
    onWord: "新聞 / 新幹線",
    onReading: "しんぶん / しんかんせん",
    onMeaning: "koran / kereta Shinkansen (majemuk)",
    kunWord: "新しい",
    kunReading: "あたらしい",
    kunMeaning: "baru (diikuti okurigana しい)",
  },
];

export default function OnyomiKunyomiPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between border-b border-hai pb-4">
        <Link
          to="/kanji"
          className="inline-flex items-center gap-2 text-xs font-medium text-nezumi hover:text-shu"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Katalog Kanji N5</span>
        </Link>
        <Badge variant="outline">Konsep Dasar Kanji</Badge>
      </div>

      {/* Editorial Header */}
      <header className="flex flex-col justify-between gap-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Panduan Membaca Kanji • <span lang="ja">音読みと訓読み</span>
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-sumi sm:text-3xl">
            Apa itu Onyomi (<span lang="ja">音読み</span>) dan Kunyomi (
            <span lang="ja">訓読み</span>)?
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-nezumi">
            Sebagian besar kanji memiliki dua jenis cara baca karena sejarah
            penyerapan aksara Han dari Tiongkok ke dalam bahasa lisan asli
            Jepang. Memahami pola ini membuat hafalan kosakata jauh lebih mudah.
          </p>
        </div>
        <HankoStamp character="読" />
      </header>

      {/* Two Core Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <article className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
          <div className="flex items-center justify-between border-b border-hai pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-shu">
                1. Onyomi (音読み)
              </span>
              <h2 className="font-serif text-xl font-bold text-sumi">
                Bacaan Asal Tionghoa
              </h2>
            </div>
            <Badge variant="shu">Ditulis Katakana</Badge>
          </div>

          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-sumi/90">
            <li>
              Berasal dari adaptasi bunyi bahasa Tionghoa kuno saat kanji mulai
              masuk ke Jepang.
            </li>
            <li>
              Di kamus dan Samido, Onyomi selalu ditulis dengan{" "}
              <strong>Katakana</strong> (misalnya{" "}
              <span lang="ja" className="font-serif font-bold">
                ニチ・サン・ショク
              </span>
              ).
            </li>
            <li>
              <strong>Kapan dipakai?</strong> Umumnya muncul ketika{" "}
              <strong>dua atau lebih kanji bergabung</strong> membentuk kata
              majemuk (<em>jukugo</em> /{" "}
              <span lang="ja" className="font-serif">
                熟語
              </span>
              ), seperti{" "}
              <span lang="ja" className="font-serif font-bold">
                火山
              </span>{" "}
              (<em>kazan</em> = gunung berapi) atau{" "}
              <span lang="ja" className="font-serif font-bold">
                食堂
              </span>{" "}
              (<em>shokudou</em> = kantin).
            </li>
          </ul>
        </article>

        <article className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
          <div className="flex items-center justify-between border-b border-hai pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-matcha">
                2. Kunyomi (訓読み)
              </span>
              <h2 className="font-serif text-xl font-bold text-sumi">
                Bacaan Asli Bahasa Jepang
              </h2>
            </div>
            <Badge variant="matcha">Ditulis Hiragana</Badge>
          </div>

          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-sumi/90">
            <li>
              Merupakan kosakata lisan asli masyarakat Jepang yang kemudian
              dipasangkan dengan makna kanji yang sesuai.
            </li>
            <li>
              Di kamus dan Samido, Kunyomi ditulis dengan{" "}
              <strong>Hiragana</strong>. Tanda titik (misalnya{" "}
              <span lang="ja" className="font-serif font-bold">
                た.べる
              </span>
              ) memisahkan bagian yang dibaca oleh kanji (<em>た</em>) dan ekor
              hiragana (<em>okurigana</em>: <em>べる</em>).
            </li>
            <li>
              <strong>Kapan dipakai?</strong> Umumnya muncul ketika{" "}
              <strong>satu kanji berdiri sendiri</strong> (
              <span lang="ja" className="font-serif font-bold">
                山
              </span>{" "}
              = <em>yama</em>,{" "}
              <span lang="ja" className="font-serif font-bold">
                水
              </span>{" "}
              = <em>mizu</em>) atau ketika kanji diikuti <em>okurigana</em> pada
              kata kerja dan kata sifat (
              <span lang="ja" className="font-serif font-bold">
                食べる・新しい
              </span>
              ).
            </li>
          </ul>
        </article>
      </div>

      {/* Comparison Table */}
      <section className="overflow-hidden rounded-[6px] border border-hai bg-kinari shadow-paper">
        <div className="flex items-center gap-2 border-b border-hai px-6 py-4">
          <Scale className="h-5 w-5 text-shu" />
          <div>
            <h2 className="font-serif text-lg font-bold text-sumi">
              Contoh Perbandingan Langsung pada Kanji N5
            </h2>
            <p className="text-xs text-nezumi">
              Perhatikan bagaimana satu kanji berubah bacaannya antara kata
              majemuk (Onyomi) dan kata tunggal/okurigana (Kunyomi).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-hai bg-washi text-xs uppercase tracking-wider text-nezumi">
              <tr>
                <th className="px-4 py-3">Kanji</th>
                <th className="px-4 py-3 text-shu">Onyomi (Kata Majemuk)</th>
                <th className="px-4 py-3 text-matcha">
                  Kunyomi (Tunggal / Okurigana)
                </th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hai">
              {EXAMPLE_PAIRS.map((row) => (
                <tr key={row.kanji} className="hover:bg-washi/60">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        lang="ja"
                        className="font-serif text-3xl font-bold text-sumi"
                      >
                        {row.kanji}
                      </span>
                      <span className="text-xs text-nezumi">{row.meaning}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div>
                        <p
                          lang="ja"
                          className="font-serif text-base font-bold text-sumi"
                        >
                          {row.onWord}
                        </p>
                        <p lang="ja" className="text-xs text-shu">
                          {row.onReading}
                        </p>
                        <p className="text-xs text-nezumi">{row.onMeaning}</p>
                      </div>
                      <AudioButton text={row.onReading.split(" / ")[0] ?? ""} size="sm" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div>
                        <p
                          lang="ja"
                          className="font-serif text-base font-bold text-sumi"
                        >
                          {row.kunWord}
                        </p>
                        <p lang="ja" className="text-xs text-matcha">
                          {row.kunReading}
                        </p>
                        <p className="text-xs text-nezumi">{row.kunMeaning}</p>
                      </div>
                      <AudioButton text={row.kunReading} size="sm" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      to={`/kanji/${encodeURIComponent(row.kanji)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-shu hover:underline"
                    >
                      <span>Buka</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Special Exceptions: Jukujikun & Rendaku (EXP-05) */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <article className="space-y-3 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
          <div className="flex items-center justify-between border-b border-hai pb-2.5">
            <h2 className="font-serif text-lg font-bold text-sumi">
              Pengecualian 1: Bacaan Khusus (<span lang="ja">熟字訓</span>)
            </h2>
            <Badge variant="kincha">Jukujikun</Badge>
          </div>
          <p className="text-xs leading-relaxed text-sumi/90">
            Beberapa gabungan kanji dibaca sebagai <strong>satu kosakata asli Jepang yang utuh</strong> tanpa mengikuti Onyomi maupun Kunyomi tiap hurufnya. Kata-kata ini wajib dihafal sebagai satu kesatuan:
          </p>
          <ul className="space-y-1.5 rounded-[4px] border border-hai bg-washi p-3.5 text-xs text-sumi">
            <li>
              <strong lang="ja" className="font-serif text-sm">今日</strong> (
              <span lang="ja">きょう</span> / <em>kyou</em>) = hari ini
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">明日</strong> (
              <span lang="ja">あした</span> / <em>ashita</em>) = besok
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">大人</strong> (
              <span lang="ja">おとな</span> / <em>otona</em>) = orang dewasa
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">一人・二人</strong> (
              <span lang="ja">ひとり・ふたり</span>) = satu orang · dua orang
            </li>
          </ul>
        </article>

        <article className="space-y-3 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
          <div className="flex items-center justify-between border-b border-hai pb-2.5">
            <h2 className="font-serif text-lg font-bold text-sumi">
              Pengecualian 2: Perubahan Bunyi (<span lang="ja">連濁</span>)
            </h2>
            <Badge variant="outline">Rendaku</Badge>
          </div>
          <p className="text-xs leading-relaxed text-sumi/90">
            Saat dua kanji bergabung menjadi kata majemuk, bunyi awal kanji kedua sering berubah menjadi bersuara (mendapat tanda <em>dakuten</em> <span lang="ja">゛</span>) agar lebih halus diucapkan:
          </p>
          <ul className="space-y-1.5 rounded-[4px] border border-hai bg-washi p-3.5 text-xs text-sumi">
            <li>
              <strong lang="ja" className="font-serif text-sm">花 + 火 → 花火</strong> (
              <span lang="ja">はな + ひ → はなび</span> / <em>hanabi</em>) = kembang api
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">本 + 棚 → 本棚</strong> (
              <span lang="ja">ほん + たな → ほんだな</span> / <em>hondana</em>) = rak buku
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">人 + 々 → 人々</strong> (
              <span lang="ja">ひと + ひと → ひとびと</span> / <em>hitobito</em>) = orang-orang
            </li>
            <li>
              <strong lang="ja" className="font-serif text-sm">青 + 空 → 青空</strong> (
              <span lang="ja">あお + そら → あおぞら</span> / <em>aozora</em>) = langit biru
            </li>
          </ul>
        </article>
      </section>

      {/* Footer Tip */}
      <div className="flex flex-col justify-between gap-4 rounded-[6px] border border-hai bg-washi p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-shu" />
          <p className="text-xs leading-relaxed text-sumi">
            <strong>Tips Belajar:</strong> Jangan menghafal daftar Onyomi &
            Kunyomi secara terpisah di luar konteks. Hafalkan langsung melalui{" "}
            <strong>contoh kosakata nyata</strong> di setiap halaman detail
            kanji dan ulangi secara terjadwal lewat <strong>Hafalan SRS</strong>
            .
          </p>
        </div>
        <Link to="/kanji">
          <Button size="sm" className="shrink-0">
            Jelajahi 106 Kanji N5 →
          </Button>
        </Link>
      </div>
    </div>
  );
}
