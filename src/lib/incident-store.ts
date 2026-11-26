import type { HybridTelemetry } from "./hybrid-ai";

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

const INCIDENTS_KEY = "pulseline_incidents_v1";
const TELEMETRY_KEY = "pulseline_telemetry_v1";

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
