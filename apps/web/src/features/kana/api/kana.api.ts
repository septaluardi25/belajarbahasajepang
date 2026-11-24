import type {
  ApiResponse,
  KanaDetailData,
  KanaExampleDto,
  KanaListData,
  KanaListItem,
  KanaScript,
  UpdateProgressData,
} from "@samido/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../../lib/api-client";
import { queryKeys } from "../../../lib/query-keys";

export type {
  KanaDetailData,
  KanaExampleDto,
  KanaListData,
  KanaListItem,
  KanaScript,
};

export function useKanaList(script: KanaScript) {
  return useQuery<KanaListData>({
    queryKey: queryKeys.kana.list(script),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<KanaListData>>(
        `/kana?script=${script}`
      );
      return res.data;
    },
  });
}

export function useKanaDetail(script: KanaScript, char: string | null) {
  return useQuery<KanaDetailData>({
    queryKey: queryKeys.kana.detail(script, char ?? ""),
    queryFn: async () => {
      const res = await apiClient<ApiResponse<KanaDetailData>>(
        `/kana/${script}/${encodeURIComponent(char ?? "")}`
      );
      return res.data;
    },
    enabled: Boolean(char),
  });
}

export function useToggleKanaRow(script: KanaScript) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      rowKey,
      completed,
    }: {
      rowKey: string;
      completed: boolean;
    }) => {
      const res = await apiClient<ApiResponse<UpdateProgressData>>(
        "/progress",
        {
          method: "POST",
          body: {
            area: "kana_row",
            refKey: `${script}:${rowKey}`,
            completed,
          },
        }
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.kana.list(script),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.progress.summary,
      });
    },
  });
}
