"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRealtimeClient, type RealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import type { AvailabilityVersion } from "@/lib/realtime";

type Props = { url: string; slug: string; sealed: SealedLiveQuery<AvailabilityVersion> };

/** Re-renders the server page when bookings change, so the free-times board stays current. */
export function LiveAvailability({ url, ...props }: Props & { url: string }) {
  const [client, setClient] = useState<RealtimeClient | null>(null);
  useEffect(() => setClient(createRealtimeClient({ url })), [url]); // browser only
  if (!client) return null;
  return (
    <RealtimeProvider client={client}>
      <Watcher {...props} />
    </RealtimeProvider>
  );
}

function Watcher({ slug, sealed }: Omit<Props, "url">) {
  const router = useRouter();
  const refreshQuery = useCallback(async () => {
    const res = await fetch("/api/availability/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    if (!res.ok) throw new Error(`renewal failed: ${res.status}`);
    return (await res.json()) as SealedLiveQuery<AvailabilityVersion>;
  }, [slug]);
  // Every server render seals a new token. Subscribe with the first one only (refreshQuery renews it),
  // otherwise each router.refresh() would resubscribe and refresh again, forever.
  const [initial] = useState(sealed);
  const { data, status } = useLiveQuery(initial, { refreshQuery });
  const version = data?.[0]?.version;
  const seen = useRef<string>(undefined);

  // Also fires for the first result, which covers changes made between the page render and subscribing.
  useEffect(() => {
    if (!version || version === seen.current) return;
    seen.current = version;
    router.refresh();
  }, [version, router]);

  return (
    <p className="mt-2 text-center text-xs text-muted" data-live-status={status} role="status">
      {status === "error" ? "העדכון החי נעצר. רעננו את הדף." : data ? "● מתעדכן בזמן אמת" : "מתחבר לעדכון חי…"}
    </p>
  );
}
