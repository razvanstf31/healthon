import type { Level } from "../types.ts";

/** Istoricul colorat (ca la Yuka), doar pe telefon: fără cont, fără server. */
export type HistoryEntry = { code: string; name: string; level: Level; date: string };

const KEY = "expozom.istoric";
const LEVELS: Level[] = ["ridicat", "moderat", "scazut", "necunoscut"];

// localStorage poate lipsi (randare pe server) sau arunca (navigare privată, spațiu plin): atunci istoricul e doar gol.
export function readHistory(): HistoryEntry[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(items)
      ? items.filter((e): e is HistoryEntry => typeof e?.code === "string" && typeof e.name === "string" && typeof e.date === "string" && LEVELS.includes(e.level))
      : [];
  } catch {
    return [];
  }
}

export function saveScan(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...readHistory().filter((e) => e.code !== entry.code)].slice(0, 20);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
