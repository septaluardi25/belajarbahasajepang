import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

import { QuizHistorySection } from "../components/QuizHistorySection";

export default function QuizHistoryPage() {
  return (
    <div className="w-full min-w-0 space-y-5">
      <Link
        to="/dasbor"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-nezumi hover:text-shu"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Dasbor Progres</span>
      </Link>

      <QuizHistorySection />
    </div>
  );
}
