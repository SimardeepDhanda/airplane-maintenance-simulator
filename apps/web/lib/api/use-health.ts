"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "./health";

/**
 * Shared /health query. Polls every 3 s until the API answers "ok" (a free-tier host waking from
 * sleep), then every 30 s. No retries: the next poll is the retry.
 */
export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "ok" ? 30_000 : 3_000),
  });
}
