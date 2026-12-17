import { LEVELS } from "./levels.ts";
import type { Exposure } from "./types.ts";

/** Ghidul OMS 2021 pentru PM2.5, media pe un an (µg/m³). Față de el spunem „de N ori” (INTERFATA.md §6). */
export const WHO_ANNUAL = 5;

type KnownLevel = "scazut" | "moderat" | "ridicat";

/** Nivelul pentru valoarea orei curente. */
export function airLevel(pm25: number): KnownLevel {
  if (pm25 <= 15) return "scazut"; // ghidul OMS 2021 pentru media pe 24 de ore
  if (pm25 <= 37.5) return "moderat"; // ținta intermediară 3 a OMS pentru media pe 24 de ore
  return "ridicat";
}

/** „De 4 ori peste ghidul OMS”, nu „PM2.5: 21” (§6). */
export function airWords(pm25: number): string {
  if (pm25 <= WHO_ANNUAL) return "În limita ghidului OMS";
  const n = Math.round(pm25 / WHO_ANNUAL);
  if (n < 2) return "Puțin peste ghidul OMS";
  // În română, de la 20 în sus numeralul cere „de”: „de 20 de ori”.
  return `De ${n}${n % 100 >= 20 || n % 100 === 0 ? " de" : ""} ori peste ghidul OMS`;
}

/** O citire: PM2.5 în µg/m³ și ora valorii, în secunde unix. */
export type AirReading = { pm25: number; time: number };

export function isAirReading(value: unknown): value is AirReading {
  const r = value as AirReading | null;
  return typeof r?.pm25 === "number" && Number.isFinite(r.pm25) && typeof r.time === "number";
}

/** Ziua și ora, pe ceasul telefonului: „17 decembrie, 11:00”. */
export function formatTime(seconds: number): string {
  return new Date(seconds * 1000).toLocaleString("ro-RO", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

/** PM2.5 acum, din API-ul Open-Meteo (fără cheie, CORS deschis). E ieșirea modelului CAMS, nu un senzor. */
export async function fetchAir([lng, lat]: [number, number]): Promise<AirReading> {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5&timeformat=unixtime`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Open-Meteo a răspuns ${res.status}`);
  const current = (await res.json())?.current;
  const reading = { pm25: current?.pm2_5, time: current?.time };
  if (!isAirReading(reading)) throw new Error("Open-Meteo nu are PM2.5 pentru acest loc");
  return reading;
}

const WHY =
  "Particulele fine din aer intră adânc în plămâni. Valoarea vine dintr-un model european al aerului, nu de la un senzor de pe strada ta.";

// [fără persoane sensibile în casă, cu bebeluș, gravidă sau astmatic]: răspunsul face sfatul mai strict (§5).
const ACTION: Record<KnownLevel, [string, string]> = {
  scazut: ["Poți aerisi și ieși afară.", "Poți aerisi și ieși afară."],
  moderat: ["Poți ieși; evită efortul mare lângă drumuri aglomerate.", "Cei sensibili din casă să evite efortul mare afară azi."],
  ridicat: ["Evită efortul mare afară azi; aerisește scurt.", "Cei sensibili din casă să stea mai mult înăuntru azi; aerisește scurt."],
};

/**
 * Rândul „Aer” pentru „Unde sunt acum”. Fără citire, nivelul e „necunoscut”: nu inventăm o valoare.
 * `live: false` = citire veche, din ultima fișă: titlul nu mai spune „acum”.
 */
export function airExposure(reading: AirReading | null, sensitive: boolean | null, live = true): Exposure {
  if (!reading) {
    return {
      id: "aer",
      label: "Aer",
      level: "necunoscut",
      title: "Aerul: nu știm acum",
      action: "Nu am putut citi aerul acum.",
      note: "Necunoscut nu înseamnă fără risc.",
      why: WHY,
      source: "Open-Meteo / CAMS. Citirea nu a reușit.",
      asOf: "",
    };
  }
  const level = airLevel(reading.pm25);
  return {
    id: "aer",
    label: "Aer",
    level,
    certainty: "modelat",
    title: `Aerul${live ? " acum" : ""}: risc ${LEVELS[level].word}`,
    action: ACTION[level][sensitive ? 1 : 0],
    note: `${airWords(reading.pm25)}.`,
    why: WHY,
    source: "Open-Meteo / CAMS, valoarea orei, comparată cu ghidul OMS pentru media pe un an (5 µg/m³).",
    asOf: formatTime(reading.time),
  };
}
