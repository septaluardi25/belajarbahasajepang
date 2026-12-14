import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { AppLayout } from "./layouts/AppLayout";
import { LoadingState } from "../components/common/LoadingState";
import HomePage from "../features/home/pages/HomePage";
import KanaListPage from "../features/kana/pages/KanaListPage";
import GrammarDetailPage from "../features/grammar/pages/GrammarDetailPage";

// Code-splitting per halaman dengan React.lazy
const KanaDetailPage = lazy(
  () => import("../features/kana/pages/KanaDetailPage"),
);
const QuizHubPage = lazy(
  () => import("../features/quiz-hub/pages/QuizHubPage"),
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
const GrammarQuizSessionPage = lazy(
  () => import("../features/grammar-test/pages/GrammarQuizSessionPage"),
);
const GrammarQuizResultPage = lazy(
  () => import("../features/grammar-test/pages/GrammarQuizResultPage"),
);
const VocabQuizSessionPage = lazy(
  () => import("../features/vocab-test/pages/VocabQuizSessionPage"),
);
const VocabQuizResultPage = lazy(
  () => import("../features/vocab-test/pages/VocabQuizResultPage"),
);
const VocabListPage = lazy(
  () => import("../features/vocabulary/pages/VocabListPage"),
);
const ThematicLessonPage = lazy(
  () => import("../features/vocabulary/pages/ThematicLessonPage"),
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
const SrsReviewPage = lazy(
  () => import("../features/srs/pages/SrsReviewPage"),
);
const DashboardPage = lazy(
  () => import("../features/dashboard/pages/DashboardPage"),
);
const QuizHistoryPage = lazy(
  () => import("../features/dashboard/pages/QuizHistoryPage"),
);
const AttributionPage = lazy(
  () => import("../features/home/pages/AttributionPage"),
);
const NotFoundPage = lazy(
  () => import("../features/home/pages/NotFoundPage"),
);

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView();
      });
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search, hash]);

  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="kana/:script" element={<KanaListPage />} />
            <Route path="kana/:script/:char" element={<KanaDetailPage />} />
            <Route path="tata-bahasa" element={<GrammarListPage />} />
            <Route path="tata-bahasa/:bab" element={<GrammarDetailPage />} />
            <Route path="kosakata" element={<VocabListPage />} />
            <Route
              path="kosakata/tematik/:slug"
              element={<ThematicLessonPage />}
            />
            <Route path="kosakata/:bab" element={<VocabChapterPage />} />
            <Route path="kanji" element={<KanjiListPage />} />
            <Route
              path="kanji/onyomi-kunyomi"
              element={<OnyomiKunyomiPage />}
            />
            <Route path="kanji/:char" element={<KanjiDetailPage />} />
            <Route path="tes" element={<QuizHubPage />} />
            <Route
              path="tes/kana"
              element={<QuizHubPage initialCategory="kana" />}
            />
            <Route path="tes/kana/:id" element={<KanaQuizSessionPage />} />
            <Route path="tes/kana/:id/hasil" element={<KanaQuizResultPage />} />
            <Route
              path="tes/tata-bahasa"
              element={<QuizHubPage initialCategory="tata-bahasa" />}
            />
            <Route
              path="tes/tata-bahasa/:id"
              element={<GrammarQuizSessionPage />}
            />
            <Route
              path="tes/tata-bahasa/:id/hasil"
              element={<GrammarQuizResultPage />}
            />
            <Route
              path="tes/kosakata"
              element={<QuizHubPage initialCategory="kosakata" />}
            />
            <Route
              path="tes/kosakata/:id"
              element={<VocabQuizSessionPage />}
            />
            <Route
              path="tes/kosakata/:id/hasil"
              element={<VocabQuizResultPage />}
            />
            <Route path="hafalan" element={<SrsReviewPage />} />
            <Route path="dasbor" element={<DashboardPage />} />
            <Route path="riwayat" element={<QuizHistoryPage />} />
            <Route path="atribusi" element={<AttributionPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
