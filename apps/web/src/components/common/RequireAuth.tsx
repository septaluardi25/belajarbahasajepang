import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuthStore } from "../../stores/auth.store";
import { LoadingState } from "./LoadingState";

export interface RequireAuthProps {
  children: ReactNode;
}

/**
 * Route guard untuk halaman yang mewajibkan login (Tes, Hafalan SRS, Dasbor, Riwayat).
 * Jika tamu mencoba mengakses, diarahkan ke /masuk?next=<path_asal> (F4.8).
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const user = useAuthStore((state) => state.user);
  const isBootstrapped = useAuthStore((state) => state.isBootstrapped);
  const location = useLocation();

  if (!isBootstrapped) {
    return (
      <div className="mx-auto max-w-[1120px] p-6">
        <LoadingState label="Memeriksa sesi buku latihan Anda..." />
      </div>
    );
  }

  if (!user) {
    const nextPath = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/masuk?next=${encodeURIComponent(nextPath)}`}
        replace
      />
    );
  }

  return <>{children}</>;
}
