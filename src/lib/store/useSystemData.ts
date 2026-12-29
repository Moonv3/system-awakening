"use client";

import { useMemo } from "react";
import type { SystemData } from "@/lib/types";
import { useSystemStore } from "./useSystemStore";

/** Stable view of the persisted slices shaped as SystemData. */
export function useSystemData(): SystemData {
  const profile = useSystemStore((state) => state.profile);
  const sessions = useSystemStore((state) => state.sessions);
  const sleep = useSystemStore((state) => state.sleep);
  const nutrition = useSystemStore((state) => state.nutrition);
  const questOverrides = useSystemStore((state) => state.questOverrides);
  const liteDays = useSystemStore((state) => state.liteDays);
  const activeDraft = useSystemStore((state) => state.activeDraft);

  return useMemo(
    () => ({ profile, sessions, sleep, nutrition, questOverrides, liteDays, activeDraft }),
    [profile, sessions, sleep, nutrition, questOverrides, liteDays, activeDraft],
  );
}
