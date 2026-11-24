import type { ApiResponse, ProgressSummaryData } from "@samido/shared";
import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../../lib/api-client";
import { queryKeys } from "../../../lib/query-keys";

export type { ProgressSummaryData };

export function useProgressSummary() {
  return useQuery<ProgressSummaryData>({
    queryKey: queryKeys.progress.summary,
    queryFn: async () => {
      const res =
        await apiClient<ApiResponse<ProgressSummaryData>>("/progress/summary");
      return res.data;
    },
  });
}
