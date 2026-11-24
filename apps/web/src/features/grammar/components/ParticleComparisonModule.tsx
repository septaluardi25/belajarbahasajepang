import { Scale } from "lucide-react";
import { Link } from "react-router";

import { AudioButton } from "../../../components/japanese/AudioButton";
import { FuriganaText } from "../../../components/japanese/FuriganaText";
import { Badge } from "../../../components/ui/badge";
import { stripFuriganaForSpeech } from "../../../lib/furigana";

interface ParticleGuideItem {
  char: string;
  reading: string;
  title: string;
  chapterRef: number;
  functions: string[];
  exampleJp: string;
  exampleId: string;
}

const SIX_PARTICLES: ParticleGuideItem[] = [
  {
    char: "は",
    reading: "wa",
    title: "Penanda Topik Kalimat",
    chapterRef: 1,
    functions: [
      "Menandai topik utama yang sedang dibicarakan ('Adapun...').",
      "Menyatakan kontras atau perbandingan antara dua hal.",
    ],
    exampleJp: "{私|わたし}は {学生|がくせい}です。",
    exampleId: "Saya adalah mahasiswa.",
  },
  {
    char: "が",
    reading: "ga",
    title: "Subjek Fokus & Objek Perasaan/Kemampuan",
    chapterRef: 9,
    functions: [
      "Menandai objek dari 好き, 上手, わかります, あります/います, ほしい.",
      "Menandai subjek baru, kata tanya subjek (だれが), dan subjek di dalam anak kalimat.",
    ],
    exampleJp: "{私|わたし}は {日本語|にほんご}が {好|す}きです。",
    exampleId: "Saya menyukai bahasa Jepang.",
  },
  {
    char: "を",
    reading: "o (wo)",
    title: "Objek Langsung & Titik Keluar/Lintas",
    chapterRef: 6,
    functions: [
      "Menandai objek langsung dari kata kerja transitif (makan, minum, membaca).",
      "Menandai tempat turun/keluar (バスを降ります) atau ruang yang dilintasi (橋を渡ります).",
    ],
    exampleJp: "{朝|あさ} パンを {食|た}べます。",
    exampleId: "Pagi hari saya makan roti.",
  },
  {
    char: "に",
    reading: "ni",
    title: "Waktu Spesifik, Keberadaan, & Penerima",
    chapterRef: 10,
    functions: [
      "Menandai waktu spesifik berangka (六時に), lokasi keberadaan (机の上にあります), dan penerima (リナさんにあげます).",
      "Menandai tujuan perpindahan (買いに行きます) dan titik tiba (駅に着きます).",
    ],
    exampleJp: "{机|つくえ}の{上|うえ}に {本|ほん}が あります。",
    exampleId: "Ada buku di atas meja.",
  },
  {
    char: "で",
    reading: "de",
    title: "Lokasi Aksi, Alat, Bahasa, & Transportasi",
    chapterRef: 6,
    functions: [
      "Menandai tempat berlangsungnya aktivitas (食堂で食べます).",
      "Menandai kendaraan (電車で), alat (はしで), bahasa (日本語で), dan batasan kelompok (一年でいちばん).",
    ],
    exampleJp: "{食堂|しょくどう}で {昼|ひる}ごはんを {食|た}べます。",
    exampleId: "Saya makan siang di kantin.",
  },
  {
    char: "へ",
    reading: "e",
    title: "Arah Tujuan Perpindahan",
    chapterRef: 5,
    functions: [
      "Menekankan arah atau tujuan dari kata kerja perpindahan: 行きます (pergi), 来ます (datang), 帰ります (pulang).",
    ],
    exampleJp: "{明日|あした} {京都|きょうと}へ {行|い}きます。",
    exampleId: "Besok saya pergi ke Kyoto.",
  },
];

const PARTICLE_COMPARISONS = [
  {
    title: "1. Perbandingan は vs が",
    leftLabel: "は (Topik / Informasi Lama / Kontras)",
    rightLabel: "が (Subjek Baru / Fokus / Kemampuan / Anak Kalimat)",
    rows: [
      {
        left: "{田中|たなか}さんは {先生|せんせい}です。(Membahas topik: Pak Tanaka)",
        right: "だれが {先生|せんせい}ですか。→ {田中|たなか}さんが {先生|せんせい}です。(Menunjuk siapa gurunya)",
      },
      {
        left: "{私|わたし}は コーヒーは {飲|の}みます。(Kontras: kopi minum, tapi mungkin teh tidak)",
        right: "{私|わたし}は コーヒーが {好|す}きです。(Objek kesukaan/kemampuan wajib memakai が)",
      },
      {
        left: "これは ケーキです。(Subjek kalimat utama memakai は)",
        right: "これは {私|わたし}が {作|つく}った ケーキです。(Subjek anak kalimat wajib memakai が)",
      },
    ],
  },
  {
    title: "2. Perbandingan に vs で",
    leftLabel: "に (Keberadaan Statis / Titik Waktu / Titik Tiba)",
    rightLabel: "で (Lokasi Aktivitas Berlangsung / Alat / Sarana)",
    rows: [
      {
        left: "{京都|きょうと}に {住|す}んでいます。(Keadaan/tempat tinggal di Kyoto)",
        right: "{京都|きょうと}で {写真|しゃしん}を {撮|と}りました。(Aktivitas memotret berlangsung di Kyoto)",
      },
      {
        left: "{部屋|へや}に {猫|ねこ}が います。(Keberadaan kucing di kamar)",
        right: "{部屋|へや}で {日本語|にほんご}を {勉強|べんきょう}します。(Aksi belajar berlangsung di kamar)",
      },
      {
        left: "{駅|えき}に {着|つ}きました。(Titik tiba di stasiun)",
        right: "{電車|でんしゃ}で {駅|えき}へ {行|い}きました。(Sarana transportasi naik kereta)",
      },
    ],
  },
  {
    title: "3. Perbandingan に vs へ",
    leftLabel: "に (Fokus Titik Tujuan Spesifik / Masuk / Tiba / Maksud)",
    rightLabel: "へ (Fokus Arah Gerakan Perpindahan)",
    rows: [
      {
        left: "{日本|にほん}に {行|い}きます。(Fokus pada titik tujuan akhir: Jepang)",
        right: "{日本|にほん}へ {行|い}きます。(Fokus pada arah menuju ke Jepang)",
      },
      {
        left: "{部屋|へや}に {入|はい}ります / {駅|えき}に {着|つ}きます。(Masuk/tiba hanya memakai に)",
        right: "{右|みぎ}へ {曲|ま}がります。(Arah belokan kanan memakai へ)",
      },
      {
        left: "デパートへ {靴|くつ}を {買|か}いに {行|い}きます。(Tujuan aksi memakai に)",
        right: "ふるさとの {母|はは}への {手紙|てがみ}。(Arah surat ditujukan kepada ibu)",
      },
    ],
  },
];

export function ParticleComparisonModule() {
  return (
    <section className="space-y-6">
      {/* 6 Core Particles Grid */}
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
        <div className="border-b border-hai pb-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-shu">
            Panduan Inti • <span lang="ja">六つの基本助詞</span>
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold text-sumi">
            Fungsi Lengkap 6 Partikel Dasar N5 (
            <span lang="ja">は・が・を・に・で・へ</span>)
          </h2>
          <p className="mt-1 text-xs text-nezumi">
            Pahami peran masing-masing partikel berikut sebelum membandingkan
            pasangan yang paling sering tertukar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SIX_PARTICLES.map((p) => (
            <div
              key={p.char}
              className="flex flex-col justify-between rounded-[6px] border border-hai bg-washi p-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-hai pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      lang="ja"
                      className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-shu bg-kinari font-serif text-xl font-bold text-shu"
                    >
                      {p.char}
                    </span>
                    <div>
                      <span className="font-mono text-xs font-bold text-sumi">
                        ({p.reading})
                      </span>
                      <h3 className="font-serif text-sm font-bold text-sumi">
                        {p.title}
                      </h3>
                    </div>
                  </div>
                  <Link to={`/tata-bahasa/${p.chapterRef}`}>
                    <Badge variant="outline">Bab {p.chapterRef}</Badge>
                  </Link>
                </div>

                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-sumi/90">
                  {p.functions.map((fn, idx) => (
                    <li key={idx}>{fn}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 rounded-[4px] border border-hai bg-kinari px-3 py-2">
                <div>
                  <p className="font-serif text-sm font-medium text-sumi">
                    <FuriganaText text={p.exampleJp} />
                  </p>
                  <p className="text-[11px] text-nezumi">{p.exampleId}</p>
                </div>
                <AudioButton
                  text={stripFuriganaForSpeech(p.exampleJp)}
                  size="sm"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Explicit Side-by-Side Comparison Tables: は vs が, に vs で, に vs へ */}
      <div className="space-y-4 rounded-[6px] border border-hai bg-kinari p-6 shadow-paper">
        <div className="flex items-center gap-2 border-b border-hai pb-3">
          <Scale className="h-5 w-5 text-shu" />
          <div>
            <h2 className="font-serif text-xl font-bold text-sumi">
              Tabel Perbandingan Partikel yang Sering Tertukar
            </h2>
            <p className="text-xs text-nezumi">
              Perbandingan langsung <span lang="ja">は</span> vs{" "}
              <span lang="ja">が</span>, <span lang="ja">に</span> vs{" "}
              <span lang="ja">で</span>, dan <span lang="ja">に</span> vs{" "}
              <span lang="ja">へ</span>.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {PARTICLE_COMPARISONS.map((comp) => (
            <div
              key={comp.title}
              className="overflow-hidden rounded-[6px] border border-hai bg-washi"
            >
              <div className="border-b border-hai bg-kinari px-4 py-2.5">
                <h3 className="font-serif text-sm font-bold text-sumi">
                  {comp.title}
                </h3>
              </div>
              <div className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-shu">
                  {comp.leftLabel}
                </div>
                <div className="bg-kinari/60 px-4 py-2 text-xs font-bold text-matcha">
                  {comp.rightLabel}
                </div>
              </div>
              <div className="divide-y divide-hai">
                {comp.rows.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 divide-y divide-hai sm:grid-cols-2 sm:divide-x sm:divide-y-0"
                  >
                    <div className="px-4 py-3 text-xs leading-relaxed text-sumi">
                      <FuriganaText text={row.left} />
                    </div>
                    <div className="px-4 py-3 text-xs leading-relaxed text-sumi">
                      <FuriganaText text={row.right} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
