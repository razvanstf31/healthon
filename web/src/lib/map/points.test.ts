import assert from "node:assert/strict";
import { test } from "node:test";
import { airLevel, airPoints, comparedTo, gapPoints, toCollection, waterPoints, type GapFile, type SensorRecord, type WaterFile } from "./points.ts";

test("valoarea se spune în cuvinte, față de ghid", () => {
  assert.equal(comparedTo(21, 5, "ghidul OMS"), "de 4 ori peste ghidul OMS");
  assert.equal(comparedTo(20, 15, "ghidul OMS"), "peste ghidul OMS");
  assert.equal(comparedTo(15, 15, "ghidul OMS"), "nu depășește ghidul OMS");
});

test("aer: o valoare imposibilă e necunoscută, nu scăzută", () => {
  assert.deepEqual([3, 15, 16, 37.5, 38, 999.9, Number.NaN].map(airLevel), ["scazut", "scazut", "moderat", "moderat", "ridicat", "necunoscut", "necunoscut"]);
});

const sensor = (id: number, timestamp: string, p2: string | null, indoor = 0): SensorRecord => ({
  timestamp,
  location: { id, latitude: "46.7", longitude: "23.6", indoor },
  sensordatavalues: p2 == null ? [{ value: "3.1", value_type: "temperature" }] : [{ value: p2, value_type: "P2" }],
});

test("aer: ultima citire a fiecărui loc; fără senzori din casă și fără senzori care nu măsoară particule", () => {
  const points = airPoints([
    sensor(1, "2026-12-17 09:30:00", "50"),
    sensor(1, "2026-12-17 09:34:01", "31"),
    sensor(2, "2026-12-17 09:34:01", "80", 1),
    sensor(3, "2026-12-17 09:34:01", null),
  ]);
  assert.equal(points.length, 1);
  assert.equal(points[0].level, "moderat");
  assert.equal(points[0].value, "particule fine de 2 ori peste ghidul OMS pentru o zi.");
  assert.match(points[0].about, /^Citit pe 17 decembrie.*11:34/); // ora României, nu UTC
});

test("apă: nivelul echipei rămâne cum e; stație de monitorizare, nu fântână; golurile sunt necunoscute", () => {
  const station = (nume: string, nitrati_mg_l: number, nivel: "scazut" | "moderat" | "ridicat", adancime_m: number) =>
    ({ type: "Feature", geometry: { type: "Point", coordinates: [24, 45] }, properties: { nume, nitrati_mg_l, nivel, adancime_m } }) as const;
  const [high, mid, low] = waterPoints({
    type: "FeatureCollection",
    features: [station("Adea F4", 125.5, "ridicat", 8.25), station("Susag F1", 30, "moderat", 18), station("Nicole?ti F1", 4, "scazut", 0)],
  } as WaterFile);
  assert.equal(high.title, "Stația de monitorizare Adea F4");
  assert.equal(high.value, "125,5 mg/l nitrați, de 3 ori peste limita de 50 mg/l.");
  assert.match(high.about, /circa 8 m; fântâna ta poate fi diferită/);
  assert.equal(mid.level, "moderat");
  assert.equal(low.title, "Stație de monitorizare a apei subterane"); // literă pierdută la sursă: fără nume
  assert.doesNotMatch(low.about, /0 m/);
  const [gap] = gapPoints({
    type: "FeatureCollection",
    features: [{ type: "Feature", geometry: { type: "Point", coordinates: [26.5, 45.7] }, properties: { nume: "Nereju", judet: "Vrancea", km_pana_la_statie: 34.4 } }],
  } as GapFile);
  assert.equal(gap.level, "necunoscut");
  assert.equal(gap.title, "Nereju, Vrancea");
  assert.equal(gap.value, "Cea mai apropiată stație cu date e la 34 km.");
  // Cel mai grav e primul (rank 0), ca harta să-l păstreze la suprapunere; golul trece înaintea lui „scăzut”.
  assert.deepEqual(toCollection([low, gap, high]).features.map((f) => f.properties?.level), ["ridicat", "necunoscut", "scazut"]);
});
