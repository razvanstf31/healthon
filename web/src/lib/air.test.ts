import assert from "node:assert/strict";
import { test } from "node:test";
import { airExposure, airLevel, airWords, isAirReading } from "./air.ts";

test("pragurile: ghidul OMS pe 24 h (15) și ținta intermediară 3 (37,5)", () => {
  assert.equal(airLevel(15), "scazut");
  assert.equal(airLevel(15.1), "moderat");
  assert.equal(airLevel(37.5), "moderat");
  assert.equal(airLevel(37.6), "ridicat");
});

test("cuvinte, nu cifre: de câte ori peste ghidul anual OMS", () => {
  assert.equal(airWords(21), "De 4 ori peste ghidul OMS"); // exemplul din INTERFATA.md §6
  assert.equal(airWords(5), "În limita ghidului OMS");
  assert.equal(airWords(6), "Puțin peste ghidul OMS");
  assert.equal(airWords(100), "De 20 de ori peste ghidul OMS");
  assert.equal(airWords(500), "De 100 de ori peste ghidul OMS");
  assert.equal(airWords(505), "De 101 ori peste ghidul OMS");
});

test("fără citire, aerul e necunoscut, nu o valoare inventată", () => {
  const air = airExposure(null, null);
  assert.equal(air.level, "necunoscut");
  assert.equal(air.certainty, undefined);
  assert.equal(airExposure({ pm25: 26.6, time: 0 }, null).certainty, "modelat");
});

test("o persoană sensibilă în casă face sfatul mai strict", () => {
  const reading = { pm25: 30, time: 0 };
  assert.notEqual(airExposure(reading, true).action, airExposure(reading, false).action);
});

test("citirea din cache se validează", () => {
  assert.ok(isAirReading({ pm25: 11.8, time: 1797498000 }));
  assert.ok(!isAirReading({ pm25: null, time: 1797498000 }));
  assert.ok(!isAirReading(null));
});
