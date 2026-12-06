import { lazy, Suspense, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const LazyToaster = lazy(() =>
  import("sonner").then((mod) => ({ default: mod.Toaster })),
);

export interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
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
              background: "#FBF8F2",
              color: "#1F1B16",
              border: "1px solid #D9D0C1",
              borderRadius: "6px",
              fontFamily: '"Noto Sans JP", system-ui, sans-serif',
            },
          }}
        />
      </Suspense>
    </QueryClientProvider>
  );
}
