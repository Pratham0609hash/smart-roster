"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { useRosterStore } from "@/lib/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const unsub = useRosterStore.persist.onFinishHydration(() => {
      if (active) setReady(true);
    });
    void useRosterStore.persist.rehydrate().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">Loading...</div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 p-2 sm:p-6 md:p-8">{children}</main>
    </div>
  );
}
