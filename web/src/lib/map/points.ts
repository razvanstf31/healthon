import type { FeatureCollection, Point } from "geojson";
import { bySeverity } from "../levels.ts";
import type { Level } from "../types.ts";

/**
 * Un punct de pe hartă, gata de citit în card, în trei rânduri (docs/INTERFATA.md §6):
 * `title` ce e; `value` continuă după cuvântul nivelului („Ridicat: …”, iar la necunoscut „Nu știm încă. …”, de aceea
 * începe cu literă mare doar acolo); `about` data și sursa, ca propoziție.
 */
export type MapPoint = { lng: number; lat: number; level: Level; title: string; value: string; about: string };

/** OMS 2021: ghidul pentru PM2,5, media pe 24 de ore (µg/m³). Pragul intermediar 3 al OMS, 37,5, e de 2,5 ori ghidul. */
const WHO_PM25_DAY = 15;
/** Limita pentru nitrați în apa de băut (UE și OMS), mg/l. */
const NITRATE_LIMIT = 50;

const NUMBER = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 });
const WHEN = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Bucharest",
});

/** „De 4 ori peste ghidul OMS”, nu „PM2.5: 21”. */
export function comparedTo(value: number, limit: number, what: string): string {
  const ratio = value / limit;
  if (ratio <= 1) return `nu depășește ${what}`;
  if (ratio < 2) return `peste ${what}`;
  return `de ${Math.round(ratio)} ori peste ${what}`;
}

export function airLevel(pm25: number): Level {
  // Senzorii trimit uneori valori imposibile (999,9): atunci nu știm.
  if (!Number.isFinite(pm25) || pm25 < 0 || pm25 > 500) return "necunoscut";
  if (pm25 <= WHO_PM25_DAY) return "scazut";
  return pm25 <= 2.5 * WHO_PM25_DAY ? "moderat" : "ridicat";
}

/** Un rând din https://data.sensor.community/airrohr/v1/filter/country=RO: ultimele ~5 minute, ora în UTC. */
export type SensorRecord = {
  timestamp: string;
  location: { id: number; latitude: string; longitude: string; indoor: number };
  sensordatavalues: { value: string | number; value_type: string }[];
};

export function airPoints(records: SensorRecord[]): MapPoint[] {
  const latest = new Map<number, { time: number; pm25: number; lng: number; lat: number }>();
  for (const r of records) {
    const p2 = r.sensordatavalues?.find((v) => v.value_type === "P2");
    // Un senzor din casă nu spune nimic despre aerul de afară.
    if (!p2 || !r.location || r.location.indoor) continue;
    const lng = Number(r.location.longitude);
    const lat = Number(r.location.latitude);
    const time = Date.parse(`${r.timestamp.replace(" ", "T")}Z`);
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Number.isNaN(time)) continue;
    const seen = latest.get(r.location.id);
    if (!seen || time > seen.time) latest.set(r.location.id, { time, pm25: Number(p2.value), lng, lat });
  }
  return [...latest.values()].map(({ time, pm25, lng, lat }) => {
    const level = airLevel(pm25);
    return {
      lng,
      lat,
      level,
      title: "Senzor de aer al unui cetățean",
      value:
        level === "necunoscut"
          ? "Senzorul a trimis o valoare greșită."
          : `particule fine ${comparedTo(pm25, WHO_PM25_DAY, "ghidul OMS pentru o zi")}.`,
      about: `Citit pe ${WHEN.format(time)}, nu e o medie pe zi. Sensor.Community (ODbL); ghidul OMS 2021 e de 15 µg/m³ pe 24 de ore.`,
    };
  });
}

/** public/data/statii.geojson (al echipei, din demo/): stațiile ANAR, cu nivelul deja calculat (≤ 25, 25–50, > 50 mg/l). */
export type WaterFile = FeatureCollection<
  Point,
  { nume: string; nitrati_mg_l: number; nivel: "scazut" | "moderat" | "ridicat"; adancime_m: number }
>;

/** O stație e o măsurătoare într-un punct, nu un verdict pentru un sat sau o fântână: cifra apare doar aici. */
export function waterPoints(file: WaterFile): MapPoint[] {
  return file.features.map(({ geometry, properties: p }) => {
    // Un „?” e o literă pierdută la sursă: nu o ghicim, stația rămâne fără nume.
    const name = p.nume && !p.nume.includes("?") ? p.nume.trim() : "";
    // 0 m poate fi izvor sau adâncime nedeclarată: atunci nu o spunem.
    const depth = p.adancime_m >= 1 ? `, circa ${Math.round(p.adancime_m)} m` : "";
    const words =
      p.nivel === "ridicat"
        ? comparedTo(p.nitrati_mg_l, NITRATE_LIMIT, "limita de 50 mg/l")
        : p.nivel === "moderat"
          ? "peste jumătate din limita de 50 mg/l"
          : "până la jumătate din limita de 50 mg/l";
    return {
      lng: geometry.coordinates[0],
      lat: geometry.coordinates[1],
      level: p.nivel,
      title: name ? `Stația de monitorizare ${name}` : "Stație de monitorizare a apei subterane",
      value: `${NUMBER.format(p.nitrati_mg_l)} mg/l nitrați, ${words}.`,
      about: `Apă subterană${depth}; fântâna ta poate fi diferită. Măsurat de ANAR, mediana 2020–2023 (CC BY 4.0).`,
    };
  });
}

/** public/data/goluri.geojson (al echipei): localități fără nicio stație cu date în apropiere. */
export type GapFile = FeatureCollection<Point, { nume: string; judet: string; km_pana_la_statie: number }>;

export function gapPoints(file: GapFile): MapPoint[] {
  return file.features.map(({ geometry, properties: p }) => ({
    lng: geometry.coordinates[0],
    lat: geometry.coordinates[1],
    level: "necunoscut",
    title: `${p.nume}, ${p.judet}`,
    value: `Cea mai apropiată stație cu date e la ${Math.round(p.km_pana_la_statie)} km.`,
    about: "Necunoscut nu înseamnă fără risc. Calculat de Expozom din stațiile ANAR (data.gov.ro, CC BY 4.0).",
  }));
}

/**
 * public/data/industrie.geojson, când va exista: pe fiecare punct `nume`, `activitate` (în cuvinte), `an` (anul raportării);
 * în `properties` de sus `sursa`, `licenta`, `preluat`. Fără nivel de risc: o fabrică pe hartă nu spune cât te afectează.
 */
export type IndustryFile = FeatureCollection<Point, { nume: string; activitate: string; an: number }> & {
  properties: { sursa: string; licenta: string };
};

export function industryPoints(file: IndustryFile): MapPoint[] {
  return file.features.map(({ geometry, properties: p }) => ({
    lng: geometry.coordinates[0],
    lat: geometry.coordinates[1],
    level: "necunoscut",
    title: p.nume,
    value: "O fabrică pe hartă nu spune cât te afectează.",
    about: `${p.activitate}. Raportat pentru ${p.an}: ${file.properties.sursa} (${file.properties.licenta}).`,
  }));
}

/** Pentru sursa hărții. `rank` mic = mai grav: la suprapunere, harta îl păstrează pe cel mai grav. */
export function toCollection(points: MapPoint[]): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: bySeverity(points).map(({ lng, lat, ...info }, rank) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: { ...info, rank },
    })),
  };
}
