// Module 22: hands the visitor's own estimate answers to /reserve so they
// never type the same details twice.
//
// Privacy: kept in sessionStorage in the visitor's own browser tab only. It is
// never put in a URL, never read by the server, and disappears when the tab
// closes. The reservation API still validates everything it receives.

import type { TrackingContext } from "@/lib/analytics/utm";

const HANDOFF_STORAGE_KEY = "lumosyn:reserve-handoff:v1";
const HANDOFF_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export type ReserveHandoff = {
  backupNeeded: string;
  installPreference: string;
  loads: string;
  name: string;
  neededBy: string;
  parish: string;
  recommendationTitle: string;
  savedAt: number;
  tracking: TrackingContext;
  whatsapp: string;
};

export function saveReserveHandoff(handoff: Omit<ReserveHandoff, "savedAt">) {
  try {
    window.sessionStorage.setItem(
      HANDOFF_STORAGE_KEY,
      JSON.stringify({ ...handoff, savedAt: Date.now() }),
    );
  } catch {
    // Storage can be blocked (private mode, strict settings). The reserve
    // page then simply asks the visitor to take the estimate.
  }
}

function isText(value: unknown): value is string {
  return typeof value === "string";
}

export function readReserveHandoff(): ReserveHandoff | null {
  try {
    const raw = window.sessionStorage.getItem(HANDOFF_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const value: unknown = JSON.parse(raw);

    if (typeof value !== "object" || value === null) {
      return null;
    }

    const record = value as Record<string, unknown>;
    const fields = [
      "backupNeeded",
      "installPreference",
      "loads",
      "name",
      "neededBy",
      "parish",
      "recommendationTitle",
      "whatsapp",
    ] as const;

    if (
      !fields.every((field) => isText(record[field])) ||
      typeof record.savedAt !== "number" ||
      Date.now() - record.savedAt > HANDOFF_MAX_AGE_MS ||
      typeof record.tracking !== "object" ||
      record.tracking === null
    ) {
      return null;
    }

    return record as unknown as ReserveHandoff;
  } catch {
    return null;
  }
}

export function clearReserveHandoff() {
  try {
    window.sessionStorage.removeItem(HANDOFF_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
