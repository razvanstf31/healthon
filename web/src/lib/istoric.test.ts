import assert from "node:assert/strict";
import { test } from "node:test";
import { dayWords, newestFirst, parseReports, reportDetails } from "./istoric.ts";

const NOW = new Date(2026, 11, 17, 9, 0); // 17 decembrie 2026, local

test("data în cuvinte simple, pe zile calendaristice", () => {
  assert.equal(dayWords(new Date(2026, 11, 17, 0, 5).toISOString(), NOW), "azi");
  assert.equal(dayWords(new Date(2026, 11, 16, 23, 55).toISOString(), NOW), "ieri");
  assert.equal(dayWords(new Date(2026, 11, 14, 12).toISOString(), NOW), "acum 3 zile");
  assert.equal(dayWords(new Date(2026, 11, 10, 12).toISOString(), NOW), "10 decembrie");
  assert.equal(dayWords(new Date(2025, 2, 3, 12).toISOString(), NOW), "3 martie 2025");
});

test("ceas în urmă sau dată stricată nu inventează nimic", () => {
  assert.equal(dayWords(new Date(2026, 11, 20).toISOString(), NOW), "azi");
  assert.equal(dayWords("nu e dată", NOW), "");
});

test("rapoartele: doar rânduri întregi, cele mai noi primele", () => {
  const ok = { ce: "febra", deCand: "De ieri", cati: "Doar eu" };
  const raw = JSON.stringify([
    { ...ok, la: "2026-12-01T10:00:00Z" },
    { ...ok, ce: "necunoscut", la: "2026-12-05T10:00:00Z" },
    { ...ok, la: "azi" },
    null,
    { ...ok, la: "2026-12-10T10:00:00Z" },
  ]);
  assert.deepEqual(parseReports(raw).map((r) => r.la), ["2026-12-10T10:00:00Z", "2026-12-01T10:00:00Z"]);
  assert.deepEqual(parseReports("{nu e json"), []);
  assert.deepEqual(parseReports(null), []);
});

test("produsele scanate: cele mai noi primele", () => {
  const items = [{ date: "2026-12-01T10:00:00Z" }, { date: "2026-12-09T10:00:00Z" }];
  assert.equal(newestFirst(items)[0].date, "2026-12-09T10:00:00Z");
});

test("rândul de detalii spune ce a ales omul", () => {
  const r = { ce: "stomac" as const, la: "", deCand: "De ieri", cati: "Doar eu" };
  assert.equal(reportDetails(r), "De ieri, doar eu");
  assert.equal(reportDetails({ ...r, cati: "Trei sau mai mulți" }), "De ieri, în casă se simt la fel: trei sau mai mulți");
});
