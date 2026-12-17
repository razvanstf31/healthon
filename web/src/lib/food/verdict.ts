import type { Level, Verdict } from "../types.ts";
import type { Judgement, OffProduct } from "./types.ts";

// Grăsimile totale nu intră: „multe” ar lovi și nucile sau uleiul de măsline. Contează partea saturată.
const NUTRIENTS = [
  { key: "sugars", word: "zahăr", high: "zahăr mult", low: "puțin zahăr" },
  { key: "salt", word: "sare", high: "sare multă", low: "puțină sare" },
  { key: "saturated-fat", word: "grăsimi saturate", high: "grăsimi saturate multe", low: "puține grăsimi saturate" },
] as const;

/**
 * Regulile, în ordine; prima care se potrivește decide. O scală în cuvinte, ca la ZOE, doar din ce scrie pe etichetă:
 * 1. Ultraprocesat (NOVA 4)                                      → ridicat, „Slab, ultraprocesat”
 * 2. Cel puțin două dintre zahăr, sare, grăsimi saturate „multe” → ridicat, „Slab”
 * 3. Exact unul „mult”                                           → moderat, „Acceptabil”
 * 4. Toate trei cunoscute și niciunul „mult”                     → scăzut, „Bun”
 * 5. Altfel lipsesc date                                         → necunoscut, „Nu știm încă” (din date lipsă nu spunem „bun”)
 * Fără bonus pentru „bio”. Fibrele și proteinele sunt plusuri; aditivii și Nutri-Score sunt rânduri neutre. Niciunul nu schimbă nivelul.
 */
export const RULES: Record<Level, Pick<Verdict, "title" | "action">> = {
  ridicat: { title: "Slab", action: "Păstrează-l pentru ocazii rare." },
  moderat: { title: "Acceptabil", action: "Consumă-l cu măsură." },
  scazut: { title: "Bun", action: "Alege-l liniștit, într-o masă variată." },
  necunoscut: { title: "Nu știm încă", action: "Citește eticheta: nu avem destule date ca să-l judecăm." },
};

export const ULTRA_TITLE = "Slab, ultraprocesat";
export const ULTRA_WHY = "După ingrediente, e un produs ultraprocesat.";

/** Verdictul pentru un produs Open Food Facts; `null` când nu are nimic de judecat (ecranul „Nu avem date”). */
export function judge(product: OffProduct): Judgement | null {
  const levels = product.nutrient_levels ?? {};
  const per100 = (field: string) => number(product.nutriments?.[`${field}_100g`]);
  const nova = [1, 2, 3, 4].includes(Number(product.nova_group)) ? Number(product.nova_group) : undefined;
  const additives = typeof product.additives_n === "number" ? product.additives_n : undefined;
  if (nova === undefined && additives === undefined && !NUTRIENTS.some(({ key }) => levels[key])) return null;

  // Cantitatea, când o avem („34,5 g zahăr la 100 g”); altfel doar cuvântul din eticheta Open Food Facts.
  const row = (key: string, word: string, fallback: string) => {
    const grams = per100(key);
    return grams === undefined ? fallback : amount(grams, word);
  };
  const highs = NUTRIENTS.filter(({ key }) => levels[key] === "high");
  const minuses = highs.map(({ key, word, high }) => row(key, word, high));
  const pluses = NUTRIENTS.filter(({ key }) => levels[key] === "low").map(({ key, word, low }) => row(key, word, low));
  const neutral: string[] = [];
  if (nova === 4) minuses.push("Ultraprocesat (NOVA 4)");

  // Pragurile din Regulamentul UE 1924/2006 pentru „sursă de”: 3 g fibre la 100 g, 12% din energie din proteine.
  const fibre = per100("fiber");
  if (fibre !== undefined && fibre >= 3) pluses.push(amount(fibre, "fibre"));
  const protein = per100("proteins");
  const kcal = per100("energy-kcal");
  if (protein !== undefined && kcal && (protein * 4) / kcal >= 0.12) pluses.push(amount(protein, "proteine"));

  if (additives === 0) neutral.push("fără aditivi");
  if (additives) {
    const codes = [...new Set((product.additives_tags ?? []).map((tag) => /^en:e(\d+)/.exec(tag)?.[1]).filter(Boolean))].map((n) => `E${n}`);
    neutral.push(`${additives === 1 ? "1 aditiv" : `${additives}${additives >= 20 ? " de" : ""} aditivi`}${codes.length ? ` (${codes.join(", ")})` : ""}`);
  }
  const grade = product.nutriscore_grade?.toUpperCase();
  if (grade && /^[A-E]$/.test(grade)) neutral.push(`Nutri-Score ${grade} (scala A–E)`);

  const highWords = highs.map(({ high }) => high);
  const complete = NUTRIENTS.every(({ key }) => levels[key]);
  let level: Level;
  let why: string;
  if (nova === 4) {
    level = "ridicat";
    why = ULTRA_WHY;
  } else if (highs.length >= 2) {
    level = "ridicat";
    why = `Are ${list(highWords)}.`;
  } else if (highs.length === 1) {
    level = "moderat";
    why = `Are ${highWords[0]}.`;
  } else if (complete) {
    level = "scazut";
    why = "Nu are mult zahăr, multă sare sau multe grăsimi saturate.";
  } else {
    level = "necunoscut";
    why = "În Open Food Facts lipsesc date de pe etichetă.";
  }

  const verdict: Verdict = { level, ...RULES[level], why };
  if (nova === 4) verdict.title = ULTRA_TITLE;
  if (level !== "necunoscut") verdict.certainty = "măsurat";
  return { verdict, minuses, pluses, neutral };
}

/** „34,5 g zahăr la 100 g”: virgulă zecimală; sub 1 g păstrăm două zecimale, ca 0,11 g sare să nu devină 0. */
function amount(grams: number, word: string): string {
  return `${grams.toLocaleString("ro-RO", { maximumFractionDigits: grams < 1 ? 2 : 1 })} g ${word} la 100 g`;
}

function number(value: number | string | undefined): number | undefined {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) ? n : undefined;
}

function list(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} și ${items.at(-1)}`;
}
