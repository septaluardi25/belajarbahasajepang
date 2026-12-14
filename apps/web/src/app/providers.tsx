import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { applyThemeToDocument } from "../lib/theme";
import { usePreferenceStore } from "../stores/preference.store";

const LazyToaster = lazy(() =>
  import("sonner").then((mod) => ({ default: mod.Toaster })),
);

export interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const theme = usePreferenceStore((s) => s.theme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: Infinity,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Suspense fallback={null}>
        <LazyToaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--kinari)",
              color: "var(--sumi)",
              border: "1px solid var(--hai)",
              borderRadius: "6px",
              fontFamily: '"Noto Sans JP", system-ui, sans-serif',
            },
          }}
        />
      </Suspense>
    </QueryClientProvider>
  );
}
