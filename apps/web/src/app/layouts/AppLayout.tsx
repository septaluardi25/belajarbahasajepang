import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CheckSquare,
  FileText,
  Grid,
  History,
  Home,
  Layers,
  LogIn,
  LogOut,
  Repeat,
  User,
} from "lucide-react";
import type { HealthResponse } from "@samido/shared";
import { apiClient } from "../../lib/api-client";
import { queryKeys } from "../../lib/query-keys";
import { useAuthStore } from "../../stores/auth.store";
import { Button } from "../../components/ui/button";

interface NavItem {
  label: string;
  to: string;
  icon: typeof Home;
  matchPrefix?: string;
}

const DESKTOP_NAV_ITEMS: readonly NavItem[] = [
  { label: "Beranda", to: "/", icon: Home },
  {
    label: "Kana (Hiragana & Katakana)",
    to: "/kana/hiragana",
    icon: Grid,
    matchPrefix: "/kana",
  },
  {
    label: "Tes Membaca Kana",
    to: "/tes/kana",
    icon: CheckSquare,
    matchPrefix: "/tes/kana",
  },
  {
    label: "Tata Bahasa N5",
    to: "/tata-bahasa",
    icon: BookOpen,
    matchPrefix: "/tata-bahasa",
  },
  {
    label: "Tes Tata Bahasa",
    to: "/tes/tata-bahasa",
    icon: FileText,
    matchPrefix: "/tes/tata-bahasa",
  },
  {
    label: "Kosakata N5",
    to: "/kosakata",
    icon: Layers,
    matchPrefix: "/kosakata",
  },
  {
    label: "Kanji & Urutan Goresan",
    to: "/kanji",
    icon: Grid,
    matchPrefix: "/kanji",
  },
  {
    label: "Hafalan SRS",
    to: "/hafalan",
    icon: Repeat,
    matchPrefix: "/hafalan",
  },
  {
    label: "Dasbor Progres",
    to: "/dasbor",
    icon: User,
    matchPrefix: "/dasbor",
  },
  {
    label: "Riwayat Skor",
    to: "/riwayat",
    icon: History,
    matchPrefix: "/riwayat",
  },
];

const MOBILE_BOTTOM_ITEMS: readonly NavItem[] = [
  {
    label: "Kana",
    to: "/kana/hiragana",
    icon: Grid,
    matchPrefix: "/kana",
  },
  {
    label: "Tes",
    to: "/tes/kana",
    icon: CheckSquare,
    matchPrefix: "/tes",
  },
  {
    label: "Tata Bahasa",
    to: "/tata-bahasa",
    icon: BookOpen,
    matchPrefix: "/tata-bahasa",
  },
  {
    label: "Kanji",
    to: "/kanji",
    icon: Layers,
    matchPrefix: "/kanji",
  },
  {
    label: "Saya",
    to: "/dasbor",
    icon: User,
    matchPrefix: "/dasbor",
  },
];

function getTopbarContext(pathname: string): { badge: string; title: string } {
  if (pathname.startsWith("/kana")) {
    return { badge: "仮名", title: "Peta Aksara Hiragana & Katakana" };
  }
  if (pathname.startsWith("/tes/kana")) {
    return { badge: "試", title: "Tes Membaca Kata Gabungan Kana" };
  }
  const grammarMatch = /^\/tata-bahasa\/(\d+)/.exec(pathname);
  if (grammarMatch) {
    return {
      badge: `第 ${grammarMatch[1]} 課`,
      title: `Tata Bahasa Dasar N5 — Bab ${grammarMatch[1]}`,
    };
  }
  if (pathname.startsWith("/tata-bahasa")) {
    return { badge: "文法", title: "Kurikulum Tata Bahasa N5 (Bab 1–25)" };
  }
  if (pathname.startsWith("/tes/tata-bahasa")) {
    return { badge: "文試", title: "Tes Tata Bahasa Dasar N5" };
  }
  const vocabMatch = /^\/kosakata\/(\d+)/.exec(pathname);
  if (vocabMatch) {
    return {
      badge: `第 ${vocabMatch[1]} 課`,
      title: `Kosakata Inti N5 — Bab ${vocabMatch[1]}`,
    };
  }
  if (pathname.startsWith("/kosakata")) {
    return { badge: "語彙", title: "Daftar Kosakata N5 (Bab 1–25)" };
  }
  if (pathname.startsWith("/kanji")) {
    return { badge: "漢字", title: "Katalog 100 Kanji N5 & Urutan Goresan" };
  }
  if (pathname.startsWith("/hafalan")) {
    return { badge: "復習", title: "Hafalan Terjadwal Harian (SRS SM-2)" };
  }
  if (pathname.startsWith("/dasbor")) {
    return { badge: "学習帳", title: "Dasbor Progres & Rekomendasi Belajar" };
  }
  if (pathname.startsWith("/riwayat")) {
    return { badge: "履歴", title: "Riwayat Skor & Evaluasi Tes" };
  }
  if (pathname.startsWith("/atribusi")) {
    return { badge: "付録", title: "Atribusi & Lisensi Sumber Terbuka" };
  }
  return { badge: "紙道", title: "Buku Latihan Bahasa Jepang N5" };
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  const healthQuery = useQuery({
    queryKey: queryKeys.health,
    queryFn: async (): Promise<HealthResponse> => {
      const raw = await apiClient<HealthResponse>("/health", {
        skipAuthRefresh: true,
      });
      return raw;
    },
    staleTime: 30_000,
    retry: 1,
  });

  const isApiHealthy = Boolean(healthQuery.data?.data.ok);
  const topbarContext = getTopbarContext(location.pathname);

  const handleLogout = async () => {
    try {
      await apiClient("/auth/logout", {
        method: "POST",
        skipAuthRefresh: true,
      });
    } catch {
      // Abaikan error jaringan saat logout, tetap hapus sesi klien
    } finally {
      clearSession();
      const { toast } = await import("sonner");
      toast.success("Anda telah keluar dari buku latihan.");
      void navigate("/masuk", { replace: true });
    }
  };

  const isItemActive = (item: NavItem): boolean => {
    if (item.to === "/") {
      return location.pathname === "/";
    }
    if (item.matchPrefix) {
      return location.pathname.startsWith(item.matchPrefix);
    }
    return location.pathname === item.to;
  };

  return (
    <div className="flex min-h-screen bg-washi text-sumi">
      {/* Desktop Left Navigation Rail (≥ 768px) */}
      <aside
        className="fixed top-0 left-0 bottom-0 z-50 hidden w-64 flex-col justify-between border-r border-hai bg-kinari md:flex"
        aria-label="Navigasi Utama Desktop"
      >
        <div className="flex flex-col overflow-y-auto">
          <Link
            to="/"
            className="flex h-16 items-center gap-2.5 border-b border-hai px-4 no-underline"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] bg-shu font-serif text-sm font-bold text-washi shadow-[1px_1px_0px_#1F1B16]"
              lang="ja"
            >
              紙
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-serif text-xl font-semibold tracking-tight text-sumi">
                Samido
              </span>
              <span className="font-serif text-xs text-nezumi" lang="ja">
                紙道
              </span>
            </div>
          </Link>

          <div className="px-4 pt-5 pb-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-nezumi">
              Silabus Belajar
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-2">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 border-l-2 px-3.5 py-2 text-sm font-medium no-underline transition-colors ${
                    active
                      ? "border-shu bg-sumi text-washi"
                      : "border-transparent text-sumi/80 hover:bg-surface-container-high hover:text-sumi"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-hai p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-nezumi">
            <span>N5 Renshū-chō</span>
            <span
              className="rounded-[2px] border border-hai bg-surface-container px-1.5 py-0.5 font-serif font-semibold text-shu"
              lang="ja"
            >
              {topbarContext.badge}
            </span>
          </div>
          <Link
            to="/atribusi"
            className="block text-xs text-nezumi underline decoration-shu underline-offset-4 hover:text-sumi"
          >
            Atribusi &amp; Lisensi Terbuka
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col pb-16 md:pl-64 md:pb-0">
        {/* Topbar */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-hai bg-kinari/95 px-4 md:px-6">
          <div className="flex items-center gap-2 text-xs text-nezumi md:text-sm">
            <Link
              to="/"
              className="flex items-center gap-1.5 font-serif text-base font-semibold text-sumi no-underline md:hidden"
            >
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-shu text-xs font-bold text-washi"
                lang="ja"
              >
                紙
              </span>
              <span>Samido</span>
            </Link>
            <span
              className="hidden font-serif text-lg font-semibold text-sumi md:inline"
              lang="ja"
            >
              {topbarContext.badge}
            </span>
            <span className="hidden text-hai md:inline">|</span>
            <span className="hidden font-medium text-sumi md:inline">
              {topbarContext.title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-hai bg-washi px-2.5 py-1 text-xs font-medium text-sumi"
              title="Status koneksi API /api/v1/health"
            >
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isApiHealthy
                    ? "bg-matcha"
                    : healthQuery.isLoading
                      ? "bg-hai"
                      : "bg-kincha"
                }`}
              />
              <span className="hidden sm:inline">
                {isApiHealthy
                  ? "Tersinkron"
                  : healthQuery.isLoading
                    ? "Memeriksa..."
                    : "Lokal"}
              </span>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/dasbor"
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-hai bg-washi px-3 py-1.5 text-xs font-medium text-sumi no-underline hover:border-sumi"
                >
                  <User className="h-3.5 w-3.5 text-shu" aria-hidden="true" />
                  <span>{user.displayName}</span>
                  {user.role === "admin" ? (
                    <span className="rounded-[2px] bg-shu px-1.5 py-0.5 text-[10px] font-bold uppercase text-washi">
                      Admin
                    </span>
                  ) : null}
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleLogout()}
                  aria-label="Keluar dari akun"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/masuk"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[4px] border border-sumi bg-transparent px-3 py-1.5 text-xs font-medium text-sumi no-underline hover:bg-surface-container-high"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Masuk</span>
                </Link>
                <Link
                  to="/daftar"
                  className="inline-flex min-h-[36px] items-center rounded-[4px] border border-sumi bg-sumi px-3 py-1.5 text-xs font-medium text-washi no-underline hover:bg-black"
                >
                  <span>Daftar</span>
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Top Hairline Progress */}
        <div className="h-[2px] w-full bg-hai" aria-hidden="true">
          <div className="h-[2px] w-24 bg-shu" />
        </div>

        {/* Route Content (ISS-02: standardisasi outer container & padding seragam untuk seluruh halaman) */}
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>

        {/* Editorial Footer */}
        <footer className="border-t border-hai bg-kinari px-6 py-4">
          <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-2 text-xs text-nezumi sm:flex-row">
            <div className="flex items-center gap-2">
              <span className="font-serif font-semibold text-sumi" lang="ja">
                紙道 Samido
              </span>
              <span>— Belajar Bahasa Jepang dari Nol s.d. JLPT N5</span>
            </div>
            <div className="flex items-center gap-4">
              <NavLink
                to="/atribusi"
                className="text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
              >
                Atribusi &amp; Lisensi (KanjiVG &amp; KANJIDIC2)
              </NavLink>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Web Bottom Navigation Bar (< 768px) */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-50 grid h-15 grid-cols-5 border-t border-hai bg-kinari md:hidden"
        aria-label="Navigasi Utama Mobile Web"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 border-t-2 text-[11px] no-underline ${
                active
                  ? "border-shu font-bold text-sumi"
                  : "border-transparent font-medium text-nezumi"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
