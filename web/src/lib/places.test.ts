import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gpsFisa, layerValue, stationLine, teamFisa, type TeamPlace } from "./places.ts";

// Sursa unică a datelor demo (copiată în public/data la pornire).
const TEAM: TeamPlace[] = JSON.parse(readFileSync(new URL("../../../demo/date.json", import.meta.url), "utf8")).locuri;
const none = { fantana: null, vulnerabil: null };

test("textele echipei trec neschimbate", () => {
  for (const t of TEAM) {
    const f = teamFisa(t, none);
    assert.equal(f.verdict.title, t.verdict.titlu);
    assert.equal(f.verdict.action, t.verdict.actiune);
    assert.equal(f.verdict.note, t.verdict.detaliu);
    assert.equal(f.cta?.label, t.verdict.buton);
    assert.deepEqual(
      f.rows.map((r) => r.why),
      t.straturi.map((s) => s.explicatie),
    );
  }
});

test("răspunsurile adaugă o propoziție sub textul echipei, nu îl rescriu", () => {
  const t = TEAM.find((x) => x.verdict.strat === "apa")!;
  const note = teamFisa(t, { fantana: true, vulnerabil: true }).verdict.note!;
  assert.ok(note.startsWith(t.verdict.detaliu) && note.length > t.verdict.detaliu.length);
  assert.match(teamFisa(t, { fantana: false, vulnerabil: null }).verdict.note!, /primărie/);
});

test("„necunoscut” rămâne necunoscut, fără certitudine afișată", () => {
  for (const t of TEAM) {
    for (const r of teamFisa(t, none).rows) {
      if (r.level === "necunoscut") assert.equal(r.certainty, undefined);
    }
  }
});

test("„Unde sunt acum”: aerul live, restul necunoscut; fără citire, totul necunoscut", () => {
  const live = gpsFisa([26.1, 44.4], { pm25: 40, time: 0 }, true, none);
  assert.equal(live.verdict.title, "Aerul acum: risc ridicat");
  assert.ok(live.rows.filter((r) => r.id !== "aer").every((r) => r.level === "necunoscut"));
  assert.ok(gpsFisa([26.1, 44.4], null, false, none).rows.every((r) => r.level === "necunoscut"));
  assert.equal(gpsFisa([26.1, 44.4], { pm25: 40, time: 0 }, false, none).verdict.title, "Aerul: risc ridicat");
});

test("replica bufniței: distanța vine din datele echipei, altfel fără număr", () => {
  const byId = (id: string) => TEAM.find((t) => t.id === id);
  assert.equal(stationLine(byId("stoenesti")), "Am date de la o stație la 2,5 km.");
  assert.equal(stationLine(byId("nereju")), "Aici nu avem încă o stație aproape."); // stația e la 34 km, fără sursă
  assert.equal(stationLine(byId("bucuresti")), "Aici nu avem încă o stație aproape.");
  assert.equal(stationLine(undefined), "Aici nu avem încă o stație aproape.");
});

test("valoarea din „De ce?” vine din fișier, cu virgulă, și lipsește când nu există", () => {
  const stoenesti = TEAM.find((t) => t.id === "stoenesti");
  assert.equal(layerValue(stoenesti, "apa"), "125,5 mg/l nitrați");
  assert.equal(layerValue(stoenesti, "radon"), null);
  assert.equal(layerValue(undefined, "apa"), null);
});
