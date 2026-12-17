import { GUIDES } from "../components/loc/guides.ts";
import { ALLERGENS, isBaby, type Member, type Water } from "./family.ts";
import { LEVELS } from "./levels.ts";
import type { TeamPlace } from "./places.ts";
import type { Level, Place } from "./types.ts";

/**
 * „Cum mă simt”: din cele trei răspunsuri și din ce știe deja aplicația (omul ales, locul și apa lui, datele echipei
 * pentru acel loc) facem câteva propoziții de făcut, cea mai importantă prima. Fără diagnostic și fără cauze: când
 * legăm de apă sau de aer, spunem ce știm despre loc și „Nu știm dacă e de la apă”. Textele echipei sunt luate întocmai.
 */
export type Symptom = "stomac" | "respiratie" | "febra" | "piele" | "altceva";

export const SYMPTOMS: { id: Symptom; label: string }[] = [
  { id: "stomac", label: "Stomac: greață, vărsături sau diaree" },
  { id: "respiratie", label: "Respirație: tuse sau nas înfundat" },
  { id: "febra", label: "Febră sau frisoane" },
  { id: "piele", label: "Piele sau ochi iritați" },
  { id: "altceva", label: "Altceva" },
];
export const SINCE = ["De azi", "De ieri", "De 2–3 zile", "De mai mult"];
export const HOW_MANY = ["Doar eu", "Doi", "Trei sau mai mulți"];

/** Indicii răspunsurilor: `deCand` în SINCE, `cati` în HOW_MANY. */
export type Answers = { ce: Symptom; deCand: number; cati: number };

/** Ce știm despre om: profilul lui (cu locul și apa deja rezolvate) sau nimic; locul și apa casei altfel. */
export type Context = { member: Member | null; loc: Place | null; apa: Water[]; team: TeamPlace | null };

export type Reply = {
  /** Ce faci, cea mai importantă prima. Niciodată goală. */
  lines: string[];
  /** Rândul care deschide ecranul 112. */
  emergency: string;
};

// Texte noi, scrise aici; restul vin din GUIDES (components/loc/guides.ts) și din lib/places.ts.
export const DOCTOR_IF_WORSE = "Dacă te simți mai rău, sună medicul de familie."; // textul echipei de pe „Mulțumim”
export const DOCTOR_NOW = "Sună medicul de familie.";
export const BABY = "La un bebeluș, nu aștepta: sună azi medicul de familie.";
export const SEVERAL = "Sunteți mai mulți cu aceleași semne: spune-i asta medicului.";
export const NOT_SURE_WATER = "Nu știm dacă e de la apă.";
export const EMERGENCY = "Dacă apar semne grave, sună la 112.";
const WATER_SENSITIVE = "Pentru bebeluș sau gravidă, folosește apă îmbuteliată până ai rezultatul."; // lib/places.ts, householdSentence

const known = (x?: string): Level => (x && x in LEVELS ? (x as Level) : "necunoscut");

/** „Apa din fântână: risc ridicat.” doar când verdictul echipei pentru loc e chiar apa; altfel nu știm. */
function waterStatus(team: TeamPlace | null): string {
  return team?.verdict.strat === "apa" ? `${team.verdict.titlu}.` : "Apa din fântână: nu știm.";
}

/** „Aerul din București: risc ridicat.”, din stratul de aer al echipei; fără date, „nu știm”. */
function airStatus(loc: Place, team: TeamPlace | null): { text: string; level: Level } {
  const level = known(team?.straturi.find((s) => s.strat === "aer")?.nivel);
  if (level === "necunoscut") return { text: `Aerul din ${loc.name}: nu știm. Necunoscut nu înseamnă fără risc.`, level };
  return { text: `Aerul din ${loc.name}: risc ${LEVELS[level].word}.`, level };
}

const list = (w: string[]) => (w.length < 2 ? (w[0] ?? "") : `${w.slice(0, -1).join(", ")} și ${w[w.length - 1]}`);

export function reply(a: Answers, c: Context): Reply {
  const m = c.member;
  const baby = !!m && isBaby(m);
  const urgentDoctor = !baby && (a.deCand >= 2 || !!m?.sarcina); // de 2–3 zile sau mai mult, ori sarcină: fără „dacă”
  const lines: string[] = [];

  if (baby) lines.push(BABY);
  if (urgentDoctor) lines.push(DOCTOR_NOW);

  if (a.ce === "stomac" && c.apa.includes("fantana")) {
    lines.push(baby ? GUIDES.fantana[4] : m?.sarcina ? WATER_SENSITIVE : GUIDES.fantana[0]);
    lines.push(`${NOT_SURE_WATER} ${waterStatus(c.team)}`);
  }

  if (a.ce === "respiratie") {
    if (m?.astm) lines.push(GUIDES.aer[2]);
    if (c.loc) {
      const air = airStatus(c.loc, c.team);
      lines.push(air.level === "ridicat" || air.level === "moderat" ? `${air.text} ${GUIDES.aer[0]}` : air.text);
    }
  }

  // Alergiile la mâncare (fără polen) contează la stomac și la piele: eticheta e singurul lucru pe care îl poate verifica omul.
  const food = ALLERGENS.filter((x) => x.id !== "polen" && m?.alergii?.includes(x.id)).map((x) => x.label.toLowerCase());
  if ((a.ce === "stomac" || a.ce === "piele") && food.length) lines.push(`Alergie la ${list(food)}: verifică eticheta la ce s-a mâncat azi.`);

  if (a.cati > 0) lines.push(SEVERAL);
  if (!baby && !urgentDoctor) lines.push(DOCTOR_IF_WORSE);

  return { lines, emergency: a.ce === "respiratie" ? GUIDES.aer[3] : EMERGENCY };
}

/** Rândul de deasupra răspunsului, ca omul să vadă ce a spus: „Febră sau frisoane, de ieri”. */
export function echo(a: Answers): string {
  return [SYMPTOMS.find((s) => s.id === a.ce)?.label, SINCE[a.deCand]?.toLowerCase()].filter(Boolean).join(", ");
}
