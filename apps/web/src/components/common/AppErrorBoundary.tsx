import * as React from "react";

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes("dynamically imported module") ||
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("failed to fetch")
  );
}

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Samido ErrorBoundary:", error, info.componentStack);
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-washi px-4 py-12 text-sumi">
        <div className="w-full max-w-md space-y-5 rounded-[6px] border-2 border-sumi bg-kinari p-6 text-center shadow-paper sm:p-8">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[4px] border-2 border-shu bg-washi font-serif text-xl font-bold text-shu">
            <span lang="ja">紙</span>
          </div>

          <div className="space-y-2">
            <h1 className="m-0 font-serif text-xl font-bold text-sumi">
              {this.state.isChunkError
                ? "Versi Baru Samido Tersedia"
                : "Terjadi Kendala Saat Memuat Halaman"}
            </h1>
            <p className="m-0 text-sm leading-relaxed text-nezumi">
              {this.state.isChunkError
                ? "Aplikasi baru saja diperbarui. Muat ulang halaman untuk mengambil berkas terbaru — seluruh progres belajar Anda tetap aman di browser ini."
                : "Maaf, tampilan halaman mengalami gangguan tak terduga. Progres belajar lokal Anda tetap tersimpan dengan aman."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-sumi bg-sumi px-5 py-2 text-xs font-medium text-washi transition-opacity hover:opacity-90"
            >
              Muat Ulang Halaman
            </button>
            <a
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-hai bg-washi px-5 py-2 text-xs font-medium text-sumi no-underline transition-colors hover:border-sumi"
            >
              Kembali ke Beranda
            </a>
          </div>
        </div>
      </div>
    );
  }
}
