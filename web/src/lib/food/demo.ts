import type { Level } from "../types.ts";
import type { ProductResult } from "./types.ts";
import { RULES, ULTRA_WHY } from "./verdict.ts";

/** Un produs din `demo/date.json`: precalculat de echipă (17.12.2026), textele se afișează exact așa. */
export type DemoProduct = {
  cod: string;
  nume: string;
  brand?: string;
  are_date: boolean;
  verdict: { nivel: string; titlu: string };
  minusuri?: string[];
  plusuri?: string[];
  neutre?: string[];
  nutriscore?: string | null;
  nova?: number | null;
  mai_bune?: { cod: string; nume: string; brand?: string; nutriscore?: string }[];
  mesaj?: string;
  buton?: string;
};

/** Textele echipei pentru „Nu avem date”, folosite și când produsul vine live sau lipsește din Open Food Facts. */
export const NO_DATA = {
  title: "Nu avem date încă",
  message: "Fotografiază lista de ingrediente și ne ajuți să îl completăm.",
  button: "Fotografiază eticheta",
};

// „necunoscut” rămâne necunoscut; orice nivel nou din fișier cade tot acolo, nu devine „bun”.
const LEVELS: Record<string, Level> = { slab: "ridicat", necunoscut: "necunoscut" };

export function fromDemo(p: DemoProduct): Extract<ProductResult, { status: "found" | "no_data" }> {
  const summary = {
    code: p.cod,
    name: p.nume,
    brand: p.brand,
    source: "Open Food Facts (ODbL), date precalculate 17.12.2026",
    novaEstimate: null,
    alerts: null, // `alerta` e null în fișierul de azi; forma ei nu e încă stabilită
  };
  if (!p.are_date)
    return { status: "no_data", ...summary, title: p.verdict.titlu || NO_DATA.title, message: p.mesaj || NO_DATA.message, button: p.buton || NO_DATA.button };

  const level = LEVELS[p.verdict.nivel] ?? "necunoscut";
  return {
    status: "found",
    ...summary,
    verdict: { level, title: p.verdict.titlu, action: RULES[level].action, why: p.nova === 4 ? ULTRA_WHY : "", certainty: level === "necunoscut" ? undefined : "măsurat" },
    minuses: p.minusuri ?? [],
    pluses: p.plusuri ?? [],
    neutral: [...(p.neutre ?? []), ...(p.nutriscore ? [`Nutri-Score ${p.nutriscore} (scala A–E)`] : [])],
    better: (p.mai_bune ?? []).map((b) => ({ code: b.cod, name: b.nume, brand: b.brand, nutriscore: b.nutriscore })),
  };
}
