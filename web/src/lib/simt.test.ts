import assert from "node:assert/strict";
import { test } from "node:test";
import team from "../../public/data/date.json" with { type: "json" };
import { GUIDES } from "../components/loc/guides.ts";
import type { TeamPlace } from "./places.ts";
import { BABY, DOCTOR_IF_WORSE, DOCTOR_NOW, EMERGENCY, NOT_SURE_WATER, reply, SEVERAL, type Context } from "./simt.ts";
import type { Place } from "./types.ts";

const at = (id: string) => (team.locuri as TeamPlace[]).find((t) => t.id === id)!;
const STOENESTI: Place = { id: "stoenesti", name: "Stoenești, Olt", county: "Olt", center: [24.48, 44.1], zoom: 10 };
const BUCURESTI: Place = { id: "bucuresti", name: "București", county: "București", center: [26.1, 44.41], zoom: 10 };
const NOWHERE: Context = { member: null, loc: null, apa: [], team: null };

test("fără familie: doar medicul și 112", () => {
  const r = reply({ ce: "febra", deCand: 0, cati: 0 }, NOWHERE);
  assert.deepEqual(r.lines, [DOCTOR_IF_WORSE]);
  assert.equal(r.emergency, EMERGENCY);
});

test("bebeluș cu fântână: medicul azi primul, apoi apa", () => {
  const r = reply({ ce: "stomac", deCand: 0, cati: 0 }, { member: { luni: 4 }, loc: STOENESTI, apa: ["fantana"], team: at("stoenesti") });
  assert.deepEqual(r.lines, [BABY, GUIDES.fantana[4], `${NOT_SURE_WATER} Apa din fântână: risc ridicat.`]);
});

test("fântână fără verdict de apă: nu știm", () => {
  const r = reply({ ce: "stomac", deCand: 0, cati: 0 }, { member: null, loc: BUCURESTI, apa: ["fantana"], team: at("bucuresti") });
  assert.ok(r.lines.includes(`${NOT_SURE_WATER} Apa din fântână: nu știm.`));
});

test("astm în București: inhalatorul, aerul de acolo, 112 pentru lipsă de aer", () => {
  const r = reply({ ce: "respiratie", deCand: 0, cati: 0 }, { member: { luni: 33 * 12, astm: true }, loc: BUCURESTI, apa: [], team: at("bucuresti") });
  assert.deepEqual(r.lines, [GUIDES.aer[2], `Aerul din București: risc ridicat. ${GUIDES.aer[0]}`, DOCTOR_IF_WORSE]);
  assert.equal(r.emergency, GUIDES.aer[3]);
});

test("loc fără date: aerul necunoscut, nu fără risc", () => {
  const r = reply({ ce: "respiratie", deCand: 0, cati: 0 }, { ...NOWHERE, loc: { ...STOENESTI, id: "x", name: "Satu Mare" } });
  assert.ok(r.lines.includes("Aerul din Satu Mare: nu știm. Necunoscut nu înseamnă fără risc."));
});

test("alergii la mâncare la stomac și piele; polenul nu", () => {
  const c = { ...NOWHERE, member: { alergii: ["polen", "lapte", "arahide"] } } as Context;
  assert.ok(reply({ ce: "piele", deCand: 0, cati: 0 }, c).lines.includes("Alergie la lapte și arahide: verifică eticheta la ce s-a mâncat azi."));
  assert.ok(reply({ ce: "febra", deCand: 0, cati: 0 }, c).lines.every((l) => !l.startsWith("Alergie")));
});

test("de 2–3 zile sau sarcină: medicul primul; mai mulți: se spune medicului", () => {
  assert.deepEqual(reply({ ce: "altceva", deCand: 2, cati: 2 }, NOWHERE).lines, [DOCTOR_NOW, SEVERAL]);
  assert.equal(reply({ ce: "febra", deCand: 0, cati: 0 }, { ...NOWHERE, member: { luni: 360, sarcina: true } }).lines[0], DOCTOR_NOW);
});
