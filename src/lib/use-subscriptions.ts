"use client";

import useSWR from "swr";
import type { Subscription } from "@/types/subscription";

interface SubscriptionsResponse {
  source: "live" | "sample";
  fetchedAt: string;
  failed: string[];
  items: Subscription[];
}

const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`API error: ${r.status}`);
    return r.json();
  });

export function useSubscriptions() {
  const { data, error, isLoading } = useSWR<SubscriptionsResponse>(
    "/api/subscriptions",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60_000, // 1분 내 중복 요청 방지
    }
  );

  return {
    subscriptions: data?.items ?? [],
    isSample: data?.source === "sample",
    isPartial: (data?.failed?.length ?? 0) > 0,
    fetchedAt: data?.fetchedAt,
    isLoading,
    isError: !!error,
  };
}
