"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { seedConfig } from "@/lib/seed";
import type { Config, Roster } from "@/lib/types";

type RosterStore = {
  config: Config;
  roster: Roster;
  month: string;
  updateConfig: (fn: (config: Config) => Config) => void;
  setRoster: (roster: Roster) => void;
  setMonth: (month: string) => void;
  reset: () => void;
};

export const useRosterStore = create<RosterStore>()(
  persist(
    (set) => ({
      config: seedConfig,
      roster: {},
      month: "2026-12",
      updateConfig: (fn) =>
        set((state) => ({
          config: fn(state.config),
        })),
      setRoster: (roster) => set({ roster }),
      setMonth: (month) => set({ month }),
      reset: () =>
        set({
          config: seedConfig,
          roster: {},
          month: "2026-12",
        }),
    }),
    {
      name: "smart-roster-v1",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
          : localStorage,
      ),
    },
  ),
);
