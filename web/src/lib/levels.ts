import type { Level } from "./types.ts";

/** Clasele sunt scrise întregi ca să le vadă tailwind. */
export const LEVELS: Record<Level, { word: string; text: string }> = {
  ridicat: { word: "ridicat", text: "text-danger" },
  moderat: { word: "moderat", text: "text-warn" },
  scazut: { word: "scăzut", text: "text-ok" },
  necunoscut: { word: "necunoscut", text: "text-unknown" },
};

// „Necunoscut” stă deasupra lui „scăzut”: ce nu știm nu e sigur.
const ORDER: Level[] = ["ridicat", "moderat", "necunoscut", "scazut"];

/** Cel mai grav risc e primul (§4). Nu facem medie: o medie ascunde apa rea sub aerul bun. */
export function bySeverity<T extends { level: Level }>(items: T[]): T[] {
  return [...items].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));
}
