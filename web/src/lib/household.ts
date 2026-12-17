import type { Household } from "./types.ts";

/** Cine e acasă, din pasul „Cine e acasă?” al primei deschideri. */
export type Person = "bebelus" | "gravida" | "astm";

const WORD: Record<Person, string> = { bebelus: "bebeluș", gravida: "gravidă", astm: "astmatic" };

/** „a”, „a și b”, „a, b și c”. */
function list(words: string[]): string {
  return words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} și ${words[words.length - 1]}`;
}

/**
 * Rândul de sub cale, care crește cu fiecare răspuns: „Stoenești, Olt, cu fântână și bebeluș”.
 * După „fără fântână” oamenii cer propriul „cu”, altfel „fără” s-ar citi și despre ei.
 */
export function householdSummary(place: string, h: Household, people: Person[]): string {
  const who = people.map((p) => WORD[p]);
  if (h.vulnerabil === true && who.length === 0) who.push("cineva sensibil"); // „Da” din pagină, fără să știm cine
  let tail = "";
  if (h.fantana === true) tail = who.length ? `cu fântână${who.length === 1 ? " și " : ", "}${list(who)}` : "cu fântână";
  else if (h.fantana === false) tail = who.length ? `fără fântână, cu ${list(who)}` : "fără fântână";
  else if (who.length) tail = `cu ${list(who)}`;
  return tail ? `${place}, ${tail}` : place;
}
