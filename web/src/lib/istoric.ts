import { HOW_MANY, SINCE, SYMPTOMS, type Symptom } from "./simt.ts";

/** Răspunsurile din „Cum mă simt”, așa cum le scrie src/app/simt/page.tsx în telefon. Nu păstrează cine a răspuns, deci nici nume. */
export const REPORTS_KEY = "expozom.rapoarte";
export type Report = { ce: Symptom; deCand: string; cati: string; la: string };

const MONTHS = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];
const SYMPTOM_IDS = new Set<string>(SYMPTOMS.map((s) => s.id));
const time = (iso: string) => new Date(iso).getTime();

/** În localStorage poate fi orice: păstrăm doar rândurile întregi, cele mai noi primele. */
export function parseReports(raw: string | null): Report[] {
  try {
    const items: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(items)) return [];
    return items
      .filter((e): e is Report => !!e && SYMPTOM_IDS.has(e.ce) && typeof e.deCand === "string" && typeof e.cati === "string" && typeof e.la === "string" && !Number.isNaN(time(e.la)))
      .sort((a, b) => time(b.la) - time(a.la));
  } catch {
    return [];
  }
}

export const newestFirst = <T extends { date: string }>(items: T[]): T[] => [...items].sort((a, b) => time(b.date) - time(a.date));

export function readReports(): Report[] {
  try {
    return parseReports(localStorage.getItem(REPORTS_KEY));
  } catch {
    return [];
  }
}

export function clearReports(): void {
  try {
    localStorage.removeItem(REPORTS_KEY);
  } catch {}
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** „azi”, „ieri”, „acum 3 zile”, apoi „12 martie” (cu anul, dacă nu e cel curent). Zile calendaristice, nu 24 de ore. Dată stricată: gol. */
export function dayWords(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (days <= 0) return "azi"; // ceasul telefonului poate fi în urmă: o dată din viitor nu devine „peste o zi”
  if (days === 1) return "ieri";
  if (days < 7) return `acum ${days} zile`;
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? day : `${day} ${d.getFullYear()}`;
}

/** „De ieri, doar eu” sau „De ieri, în casă se simt la fel: doi”; ce a ales omul, în cuvintele lui. */
export function reportDetails(r: Report): string {
  const who = r.cati === HOW_MANY[0] ? r.cati.toLowerCase() : `în casă se simt la fel: ${r.cati.toLowerCase()}`;
  return `${SINCE.includes(r.deCand) ? r.deCand : "Fără dată"}, ${who}`;
}

export const symptomLabel = (r: Report) => SYMPTOMS.find((s) => s.id === r.ce)?.label ?? "";
