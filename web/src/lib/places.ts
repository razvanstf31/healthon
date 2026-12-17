import { airExposure, type AirReading } from "./air.ts";
import { bySeverity, LEVELS } from "./levels.ts";
import type { Certainty, Exposure, Household, Level, Place, Verdict } from "./types.ts";

/** Un loc din demo/date.json: date precalculate de echipă. Textele se afișează exact așa (`_nota` din fișier). */
export type TeamPlace = {
  id: string;
  nume: string;
  judet: string;
  lat: number;
  lon: number;
  verdict: { strat: string; nivel: string; titlu: string; actiune: string; detaliu: string; buton: string };
  straturi: {
    strat: string;
    eticheta: string;
    nivel: string;
    certitudine: string;
    explicatie: string;
    valoare?: number | null;
    unitate?: string | null;
    perioada: string | null;
    sursa: string | null;
  }[];
  de_ce: string;
};

/** Fișa unui loc, gata de desenat: cardul, butonul lui și rândurile. */
export type Fisa = {
  place: Place;
  verdict: Verdict;
  /** Stratul verdictului: el alege harta și „De ce?”. */
  layer: Exposure["id"];
  /** Singurul buton principal: ghidul de testare a apei, ghidul pentru aer sau foaia „De ce?”. */
  cta: { label: string; opens: "fantana" | "aer" | "de-ce" } | null;
  rows: Exposure[];
  /** Fraza de ansamblu a echipei, arătată în „De ce?” deasupra explicației stratului. */
  deCe?: string;
};

const level = (x: string): Level => (x in LEVELS ? (x as Level) : "necunoscut"); // un nivel greșit nu devine „fără risc”
const certainty = (x: string): Certainty | undefined => (x === "estimat" || x === "modelat" || x === "măsurat" ? x : undefined);

export function placeOf(t: TeamPlace): Place {
  return { id: t.id, name: t.nume === t.judet ? t.nume : `${t.nume}, ${t.judet}`, county: t.judet, center: [t.lon, t.lat], zoom: 10 };
}

/** O singură propoziție adăugată sub textul echipei, după răspunsurile din casă (§5). Textul echipei nu se rescrie. */
function householdSentence(layer: string, lvl: Level, h: Household): string | null {
  if (layer === "apa" && h.fantana === false) return "Dacă nu ai fântână, întreabă la primărie de unde vine apa ta și cere buletinul ei de analiză.";
  if (layer === "apa" && h.vulnerabil === true) return "Pentru bebeluș sau gravidă, folosește apă îmbuteliată până ai rezultatul.";
  if (layer === "aer" && h.vulnerabil === true && lvl !== "scazut") return "Pentru cei sensibili din casă: aerisiri scurte și fără efort mare afară în zilele cu aer poluat.";
  return null;
}

export function teamFisa(t: TeamPlace, h: Household): Fisa {
  const v = t.verdict;
  const lvl = level(v.nivel);
  return {
    place: placeOf(t),
    verdict: { level: lvl, title: v.titlu, action: v.actiune, note: [v.detaliu, householdSentence(v.strat, lvl, h)].filter(Boolean).join(" "), why: t.de_ce },
    layer: v.strat as Exposure["id"],
    cta: { label: v.buton, opens: v.buton === "Unde o testez" ? "fantana" : "de-ce" },
    // Ordinea echipei: stratul verdictului e primul rând.
    rows: t.straturi.map((s) => ({
      id: s.strat as Exposure["id"],
      label: s.eticheta,
      level: level(s.nivel),
      certainty: certainty(s.certitudine),
      title: s.eticheta,
      action: "", // fișierul echipei are acțiune doar pentru verdict; rândurile nu devin card
      why: s.explicatie,
      source: s.sursa ?? "Nu avem date",
      asOf: s.perioada ?? "",
    })),
    deCe: t.de_ce,
  };
}

/**
 * Replica bufniței după alegerea locului. Fișierul echipei nu are un câmp de distanță: numărul e luat exact din
 * explicația stratului de apă, și doar când stratul are o stație ca sursă. Altfel nu spunem niciun număr.
 */
export function stationLine(t?: TeamPlace): string {
  const water = t?.straturi.find((s) => s.strat === "apa");
  const km = water?.sursa ? /(\d+(?:,\d+)?) km/.exec(water.explicatie)?.[1] : undefined;
  return km ? `Am date de la o stație la ${km} km.` : "Aici nu avem încă o stație aproape.";
}

/** „Valoarea” din foaia „De ce?”: numărul și unitatea echipei, cu virgulă zecimală. Fără valoare, nimic. */
export function layerValue(t: TeamPlace | undefined, layer: string): string | null {
  const s = t?.straturi.find((x) => x.strat === layer);
  return s?.valoare == null || !s.unitate ? null : `${String(s.valoare).replace(".", ",")} ${s.unitate}`;
}

/** „Unde sunt acum”: coordonatele vin rotunjite la ~1 km, ca să nu păstrăm casa omului (ML.md §10). */
export function gpsPlace(center: [number, number]): Place {
  return { id: "gps", name: "Unde sunt acum", county: "", center, zoom: 11 };
}

export const UNKNOWN ="Nu avem încă date pentru locul tău. Necunoscut nu înseamnă fără risc.";

/** Pentru GPS doar aerul e cunoscut (live); restul e „necunoscut”. Ordinea: cel mai grav primul (§4). */
export function gpsFisa(center: [number, number], reading: AirReading | null, live: boolean, h: Household): Fisa {
  const water: Exposure = {
    id: "apa",
    label: "Apă",
    level: "necunoscut",
    title: "Apa: nu știm încă",
    action: h.fantana === false ? "Cere buletinul de analiză al apei la operatorul de apă sau la primărie." : "Testeaz-o înainte să o dai unui bebeluș.",
    note: UNKNOWN,
    why: "Nu avem încă date despre apa din locul tău.",
    source: "Nu avem date",
    asOf: "",
  };
  const radon: Exposure = {
    id: "radon",
    label: "Radon",
    level: "necunoscut",
    title: "Radonul: nu știm încă",
    action: "Nu avem măsurători de radon pentru locul tău.",
    note: "Necunoscut nu înseamnă fără risc.",
    why: "Nu avem măsurători pentru acest loc.",
    source: "Nu avem date",
    asOf: "",
  };
  const rows = bySeverity([water, airExposure(reading, h.vulnerabil, live), radon]);
  const top = rows[0];
  const cta =
    top.id === "apa" ? { label: "Unde o testez", opens: "fantana" as const } : top.id === "aer" && top.level !== "necunoscut" ? { label: "Ce fac azi", opens: "aer" as const } : null;
  return { place: gpsPlace(center), verdict: top, layer: top.id, cta, rows };
}
