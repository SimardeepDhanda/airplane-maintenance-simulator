"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useHealth } from "@/lib/api/use-health";

// A warm API answers /health in well under a second; only a slower first answer means it is asleep.
const SHOW_AFTER_MS = 2_500;
// Waking a free Render instance takes up to about a minute. Past this, something else is wrong.
const GIVE_UP_AFTER_S = 120;

/**
 * The hosted API sleeps when idle (free tier). While it wakes, explain the wait instead of showing
 * errors, and once it answers, refetch whatever failed in the meantime.
 */
export function WarmupBanner() {
  const queryClient = useQueryClient();
  const { data, isError } = useHealth();
  const awake = data !== undefined;
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const wasWaiting = useRef(false);

  useEffect(() => {
    if (awake) return;
    const id = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(id);
  }, [awake]);

  const elapsedMs = now - startedAt;
  const waiting = !awake && (isError || elapsedMs >= SHOW_AFTER_MS);

  useEffect(() => {
    if (waiting) wasWaiting.current = true;
    if (awake && wasWaiting.current) {
      wasWaiting.current = false;
      void queryClient.refetchQueries({
        type: "active",
        predicate: (query) => query.state.status === "error",
      });
    }
  }, [awake, waiting, queryClient]);

  if (!waiting) return null;

  const seconds = Math.floor(elapsedMs / 1_000);
  const stuck = seconds >= GIVE_UP_AFTER_S;
  return (
    <div
      role="status"
      aria-label="Waking up the simulator"
      className="border-line bg-raised text-fg-muted flex shrink-0 items-center gap-3 border-b px-4 py-2 text-sm"
    >
      {stuck ? null : (
        <span
          aria-hidden
          className="border-line-strong border-t-accent size-3.5 shrink-0 animate-spin rounded-full border-2"
        />
      )}
      <p className="min-w-0">
        {stuck ? (
          <>
            <span className="text-fg font-medium">The simulator is not responding.</span> Please try
            again in a few minutes.
          </>
        ) : (
          <>
            <span className="text-fg font-medium">Waking up the simulator…</span> This demo runs on
            free hosting that sleeps when idle, so the first visit takes up to a minute. The page
            fills in on its own.
            <span className="text-fg-subtle ml-2 font-mono text-xs">{seconds}s</span>
          </>
        )}
      </p>
    </div>
  );
}
