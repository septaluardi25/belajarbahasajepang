import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { refreshSessionSingleFlight } from "../lib/api-client";
import { hasSessionHint, useAuthStore } from "../stores/auth.store";

const LazyToaster = lazy(() =>
  import("sonner").then((mod) => ({ default: mod.Toaster })),
);

export interface AppProvidersProps {
  children: ReactNode;
}

const PROTECTED_PATH_PREFIXES = ["/tes/", "/hafalan", "/dasbor", "/riwayat"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function AuthBootstrap({ children }: { children: ReactNode }) {
  const isBootstrapped = useAuthStore((state) => state.isBootstrapped);
  const setBootstrapped = useAuthStore((state) => state.setBootstrapped);

  useEffect(() => {
    if (isBootstrapped) {
      return;
    }

    if (!hasSessionHint() && !isProtectedPath(window.location.pathname)) {
      setBootstrapped(true);
      return;
    }

    refreshSessionSingleFlight()
      .catch(() => {
        // Tamu tanpa cookie refresh valid dianggap belum login
      })
      .finally(() => {
        setBootstrapped(true);
      });
  }, [isBootstrapped, setBootstrapped]);

  return <>{children}</>;
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthBootstrap>
        {children}
        <Suspense fallback={null}>
          <LazyToaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#FBF8F2",
                color: "#1F1B16",
                border: "1px solid #D9D0C1",
                borderRadius: "6px",
                fontFamily: '"Noto Sans JP", system-ui, sans-serif',
              },
            }}
          />
        </Suspense>
      </AuthBootstrap>
    </QueryClientProvider>
  );
}
