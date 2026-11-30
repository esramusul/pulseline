import type { HybridTelemetry } from "./hybrid-ai";
import { createPersistentStore } from "./use-persistent-store";

export interface IncidentEntry {
  id: string;
  timestamp: string;
  protocolId: string;
  protocolTitle: string;
  note: string;
  location: string;
  peopleCount: string;
  gps?: string;
  syncedToCloud: boolean;
}

export type TriageSeverity = "RED" | "YELLOW" | "GREEN";

export interface SurvivorProfile {
  id: string;
  name: string;
  severity: TriageSeverity;
  note: string;
}

const INCIDENTS_KEY = "pulseline_incidents_v1";
const TELEMETRY_KEY = "pulseline_telemetry_v1";
const SURVIVORS_KEY = "pulseline_survivors_v1";

const DEFAULT_SURVIVORS: SurvivorProfile[] = [
  {
    id: "s-1",
    name: "Mother (72)",
    severity: "RED",
    note: "Limited mobility, needs assistance evacuating",
  },
  {
    id: "s-2",
    name: "Me",
    severity: "GREEN",
    note: "Uninjured, able to assist",
  },
];

export function loadIncidents(): IncidentEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INCIDENTS_KEY);
    return raw ? (JSON.parse(raw) as IncidentEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveIncidents(entries: IncidentEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INCIDENTS_KEY, JSON.stringify(entries.slice(0, 30)));
  } catch {
    // ignore quota errors
  }
}

export function loadTelemetryLog(): HybridTelemetry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(TELEMETRY_KEY);
    return raw ? (JSON.parse(raw) as HybridTelemetry[]) : [];
  } catch {
    return [];
  }
}

export function saveTelemetryLog(entries: HybridTelemetry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // ignore quota errors
  }
}

/**
 * Example survivors are seeded only on the very first launch (no stored key yet).
 * Once anything is stored — including an empty list the user cleared on purpose —
 * the stored value is respected and the examples never come back.
 */
export function loadSurvivors(): SurvivorProfile[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SURVIVORS_KEY);
    if (raw === null) {
      saveSurvivors(DEFAULT_SURVIVORS);
      return DEFAULT_SURVIVORS;
    }
    const parsed = JSON.parse(raw) as SurvivorProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSurvivors(entries: SurvivorProfile[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SURVIVORS_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // ignore quota errors
  }
}

export const incidentsStore = createPersistentStore<IncidentEntry[]>({
  load: loadIncidents,
  save: saveIncidents,
  serverValue: [],
});

export const telemetryStore = createPersistentStore<HybridTelemetry[]>({
  load: loadTelemetryLog,
  save: saveTelemetryLog,
  serverValue: [],
});

export const survivorsStore = createPersistentStore<SurvivorProfile[]>({
  load: loadSurvivors,
  save: saveSurvivors,
  serverValue: [],
});
