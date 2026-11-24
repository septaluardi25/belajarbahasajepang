export function AuthWorkbookHero() {
  return (
    <section className="flex flex-col gap-6 lg:col-span-6">
      {/* Large Genko Yoshi Character Block (Stitch: Masuk & Pendaftaran) */}
      <div className="rounded-[6px] border border-hai bg-kinari p-6">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <span className="block text-xs font-medium uppercase tracking-wider text-nezumi">
              Kanji Pokok Hari Ini
            </span>
            <span className="mt-0.5 block font-serif-jp text-lg font-semibold text-sumi">
              MANABU • BELAJAR
            </span>
          </div>
          <div
            className="flex h-10 w-10 select-none items-center justify-center rounded-[2px] border border-hai bg-shu/10 font-serif-jp text-lg font-semibold text-shu"
            lang="ja"
          >
            學
          </div>
        </div>

        <div className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center rounded-[4px] border border-hai bg-washi p-4">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full text-hai"
            fill="none"
            stroke="currentColor"
            strokeDasharray="3 3"
            strokeWidth="1"
            aria-hidden="true"
          >
            <line x1="50%" x2="50%" y1="0" y2="100%" />
            <line x1="0" x2="100%" y1="50%" y2="50%" />
          </svg>
          <span
            className="absolute top-3 left-4 text-[11px] text-nezumi"
            lang="ja"
          >
            1. ツ
          </span>
          <span
            className="absolute top-3 right-4 text-[11px] text-nezumi"
            lang="ja"
          >
            2. 冖
          </span>
          <span
            className="absolute bottom-3 left-4 text-[11px] text-nezumi"
            lang="ja"
          >
            3. 子
          </span>
          <span className="absolute right-4 bottom-3 text-[11px] text-nezumi">
            16 Goresan
          </span>
          <span
            className="relative z-10 select-none font-serif-jp text-[112px] leading-none text-sumi"
            lang="ja"
          >
            學
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-hai pt-4 text-center">
          <div>
            <span className="block text-[11px] uppercase text-nezumi">
              Onyomi
            </span>
            <span className="text-sm font-medium text-sumi" lang="ja">
              GAKU (ガク)
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase text-nezumi">
              Kunyomi
            </span>
            <span className="text-sm font-medium text-sumi" lang="ja">
              mana-bu (まな・ぶ)
            </span>
          </div>
          <div>
            <span className="block text-[11px] uppercase text-nezumi">
              Makna Inti
            </span>
            <span className="text-sm font-medium text-sumi">
              Menuntut Ilmu
            </span>
          </div>
        </div>
      </div>

      {/* Philosophical Callout Quote Block */}
      <div className="rounded-[6px] border border-hai bg-surface-container-low p-6">
        <div className="mb-1 flex items-center gap-1.5 text-shu">
          <span className="font-serif-jp text-lg">「</span>
          <span className="text-xs uppercase tracking-widest text-nezumi">
            Prinsip Pensil &amp; Kertas
          </span>
        </div>
        <p className="m-0 font-serif-jp text-lg leading-relaxed italic text-sumi">
          “Belajar bahasa Jepang bukan tentang hafalan kilat, melainkan
          ketekunan goresan tinta di atas kertas.”
        </p>
        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-nezumi" lang="ja">
            — Risalah Metodologi Samido (紙道)
          </span>
          <span className="font-semibold text-matcha">
            Buku Pegangan Siswa N5
          </span>
        </div>
      </div>
    </section>
  );
}
