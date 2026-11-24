import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { AppLayout } from "./layouts/AppLayout";
import { LoadingState } from "../components/common/LoadingState";
import { RequireAuth } from "../components/common/RequireAuth";
import HomePage from "../features/home/pages/HomePage";
import KanaListPage from "../features/kana/pages/KanaListPage";
import GrammarDetailPage from "../features/grammar/pages/GrammarDetailPage";

// Code-splitting per halaman dengan React.lazy (F4.4)
const LoginPage = lazy(() => import("../features/auth/pages/LoginPage"));
const RegisterPage = lazy(() => import("../features/auth/pages/RegisterPage"));
const KanaDetailPage = lazy(
  () => import("../features/kana/pages/KanaDetailPage"),
);
const KanaQuizSetupPage = lazy(
  () => import("../features/kana-test/pages/KanaQuizSetupPage"),
);
const KanaQuizSessionPage = lazy(
  () => import("../features/kana-test/pages/KanaQuizSessionPage"),
);
const KanaQuizResultPage = lazy(
  () => import("../features/kana-test/pages/KanaQuizResultPage"),
);
const GrammarListPage = lazy(
  () => import("../features/grammar/pages/GrammarListPage"),
);
const GrammarQuizSetupPage = lazy(
  () => import("../features/grammar-test/pages/GrammarQuizSetupPage"),
);
const GrammarQuizSessionPage = lazy(
  () => import("../features/grammar-test/pages/GrammarQuizSessionPage"),
);
const GrammarQuizResultPage = lazy(
  () => import("../features/grammar-test/pages/GrammarQuizResultPage"),
);
const VocabListPage = lazy(
  () => import("../features/vocabulary/pages/VocabListPage"),
);
const VocabChapterPage = lazy(
  () => import("../features/vocabulary/pages/VocabChapterPage"),
);
const KanjiListPage = lazy(
  () => import("../features/kanji/pages/KanjiListPage"),
);
const OnyomiKunyomiPage = lazy(
  () => import("../features/kanji/pages/OnyomiKunyomiPage"),
);
const KanjiDetailPage = lazy(
  () => import("../features/kanji/pages/KanjiDetailPage"),
);
const SrsReviewPage = lazy(() => import("../features/srs/pages/SrsReviewPage"));
const DashboardPage = lazy(
  () => import("../features/dashboard/pages/DashboardPage"),
);
const QuizHistoryPage = lazy(
  () => import("../features/dashboard/pages/QuizHistoryPage"),
);
const AttributionPage = lazy(
  () => import("../features/home/pages/AttributionPage"),
);
const NotFoundPage = lazy(() => import("../features/home/pages/NotFoundPage"));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route element={<AppLayout />}>
            {/* Rute Publik */}
            <Route index element={<HomePage />} />
            <Route path="masuk" element={<LoginPage />} />
            <Route path="daftar" element={<RegisterPage />} />
            <Route path="kana/:script" element={<KanaListPage />} />
            <Route path="kana/:script/:char" element={<KanaDetailPage />} />
            <Route path="tata-bahasa" element={<GrammarListPage />} />
            <Route path="tata-bahasa/:bab" element={<GrammarDetailPage />} />
            <Route path="kosakata" element={<VocabListPage />} />
            <Route path="kosakata/:bab" element={<VocabChapterPage />} />
            <Route path="kanji" element={<KanjiListPage />} />
            <Route
              path="kanji/onyomi-kunyomi"
              element={<OnyomiKunyomiPage />}
            />
            <Route path="kanji/:char" element={<KanjiDetailPage />} />
            <Route path="atribusi" element={<AttributionPage />} />

            {/* Rute Terproteksi (Wajib Login — F4.8) */}
            <Route
              path="tes/kana"
              element={
                <RequireAuth>
                  <KanaQuizSetupPage />
                </RequireAuth>
              }
            />
            <Route
              path="tes/kana/:id"
              element={
                <RequireAuth>
                  <KanaQuizSessionPage />
                </RequireAuth>
              }
            />
            <Route
              path="tes/kana/:id/hasil"
              element={
                <RequireAuth>
                  <KanaQuizResultPage />
                </RequireAuth>
              }
            />
            <Route
              path="tes/tata-bahasa"
              element={
                <RequireAuth>
                  <GrammarQuizSetupPage />
                </RequireAuth>
              }
            />
            <Route
              path="tes/tata-bahasa/:id"
              element={
                <RequireAuth>
                  <GrammarQuizSessionPage />
                </RequireAuth>
              }
            />
            <Route
              path="tes/tata-bahasa/:id/hasil"
              element={
                <RequireAuth>
                  <GrammarQuizResultPage />
                </RequireAuth>
              }
            />
            <Route
              path="hafalan"
              element={
                <RequireAuth>
                  <SrsReviewPage />
                </RequireAuth>
              }
            />
            <Route
              path="dasbor"
              element={
                <RequireAuth>
                  <DashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="riwayat"
              element={
                <RequireAuth>
                  <QuizHistoryPage />
                </RequireAuth>
              }
            />

            {/* Halaman 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
