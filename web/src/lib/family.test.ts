import assert from "node:assert/strict";
import { test } from "node:test";
import { ageText, atHome, cleanMember, homeSummary, toggleWater, memberDetails, parseAge, decodeMember, demoFamily, encodeMember, familySummary, fromLegacy, readFamily, resolveMember, toLegacy, type Family } from "./family.ts";
import type { Place } from "./types.ts";

const STOENESTI: Place = { id: "stoenesti", name: "Stoenești, Olt", county: "Olt", center: [24.3, 44.2], zoom: 10 };
const BUCURESTI: Place = { id: "bucuresti", name: "București", county: "București", center: [26.1, 44.43], zoom: 10 };

test("vârsta se spune ca în română", () => {
  assert.equal(ageText({ luni: 4 }), "4 luni");
  assert.equal(ageText({ luni: 1 }), "1 lună");
  assert.equal(ageText({ luni: 20 }), "20 de luni");
  assert.equal(ageText({ luni: 24 }), "2 ani");
  assert.equal(ageText({ luni: 12 * 19 }), "19 ani");
  assert.equal(ageText({ luni: 12 * 29 }), "29 de ani");
  assert.equal(ageText({ luni: 12 * 101 }), "101 ani");
  assert.equal(ageText({ sub1: true }), "sub un an");
  assert.equal(ageText({}), null);
});

test("membrul curat nu are câmpuri goale, nici sarcină unde nu are sens", () => {
  assert.deepEqual(cleanMember({ nume: "  ", alergii: [], luni: 4.4, sarcina: true }), { luni: 4 });
  assert.deepEqual(cleanMember({ nume: "Maria", luni: 29 * 12, sarcina: true }), { nume: "Maria", luni: 348, sarcina: true });
  assert.deepEqual(cleanMember({ sub1: true, sarcina: true }), { sub1: true });
  assert.deepEqual(cleanMember({ luni: 5, sub1: true }), { luni: 5 }, "vârsta scrisă înlocuiește „sub un an”");
  assert.deepEqual(cleanMember({ alergii: ["soia", "polen"] }), { alergii: ["polen", "soia"] });
  assert.equal(cleanMember({ luni: -3 }).luni, 0);
  assert.equal(cleanMember({ nume: "x".repeat(99) }).nume?.length, 40);
});

test("locul și apa membrului rămân doar când diferă de ale casei", () => {
  const house = { loc: STOENESTI, apa: ["fantana" as const] };
  assert.deepEqual(cleanMember({ loc: STOENESTI, apa: ["fantana"] }, house), {});
  assert.deepEqual(cleanMember({ loc: BUCURESTI, apa: ["robinet"] }, house), { loc: BUCURESTI, apa: ["robinet"] });
  const f: Family = { ...house, membri: [{ nume: "Andrei", loc: BUCURESTI }] };
  assert.deepEqual(resolveMember(f, 0), { nume: "Andrei", loc: BUCURESTI, apa: ["fantana"] });
});

test("familia salvată de versiunea veche se mută fără pierderi", () => {
  const f = fromLegacy(STOENESTI, { fantana: true, vulnerabil: true }, ["bebelus", "gravida", "astm"]);
  assert.deepEqual(f, { loc: STOENESTI, apa: ["fantana"], membri: [{ sub1: true }, { sarcina: true }, { astm: true }] });
  assert.deepEqual(toLegacy(f), { household: { fantana: true, vulnerabil: true }, people: ["bebelus", "gravida", "astm"] });
  assert.deepEqual(fromLegacy(null, { fantana: false, vulnerabil: null }, []).apa, ["robinet"]);
  assert.deepEqual(fromLegacy(null, { fantana: null, vulnerabil: null }, []).apa, []);
});

test("fișa de azi vede fântâna oricui și păstrează răspunsurile pe care familia nu le spune", () => {
  const f: Family = { loc: null, apa: ["robinet"], membri: [{ apa: ["fantana"] }] };
  assert.equal(toLegacy(f).household.fantana, true);
  assert.deepEqual(toLegacy({ loc: null, apa: [], membri: [] }, { fantana: false, vulnerabil: true }).household, { fantana: false, vulnerabil: true });
  assert.equal(toLegacy({ loc: null, apa: [], membri: [{ nume: "Ion", luni: 600 }] }).household.vulnerabil, false);
});

test("ce e în localStorage poate fi orice", () => {
  assert.equal(readFamily(null), null);
  assert.equal(readFamily({ membri: "x" }), null);
  const f = readFamily({ loc: { id: "x", name: "X", center: [1, "a"] }, apa: ["fantana", "cola"], membri: [null, { nume: 3, alergii: ["arahide", "pește"], astm: "da" }, { luni: 4 }] });
  assert.deepEqual(f, { loc: null, apa: ["fantana"], membri: [{ alergii: ["arahide"] }, { luni: 4 }] });
});

test("rândul de sub cale", () => {
  assert.equal(familySummary({ loc: STOENESTI, apa: [], membri: [] }), "Stoenești, Olt");
  assert.equal(familySummary({ loc: STOENESTI, apa: ["fantana", "imbuteliata"], membri: [{}] }), "Stoenești, Olt, apă din fântână și îmbuteliată, o persoană");
  assert.equal(familySummary({ loc: null, apa: [], membri: [{}, {}, {}] }), "3 persoane");
});

test("linkul unui membru se citește înapoi, cu diacritice, și refuză gunoiul", () => {
  const demo = demoFamily([STOENESTI, BUCURESTI]);
  for (let i = 0; i < demo.membri.length; i++) {
    const m = resolveMember(demo, i);
    const s = encodeMember(m);
    assert.match(s, /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(decodeMember(s), m);
  }
  assert.deepEqual(decodeMember(encodeMember({ nume: "Ștefănică" })), { nume: "Ștefănică" });
  assert.equal(decodeMember("%%%"), null);
  assert.equal(decodeMember(""), null);
});

test("familia de demo", () => {
  const demo = demoFamily([STOENESTI, BUCURESTI]);
  assert.equal(familySummary(demo), "Stoenești, Olt, apă din fântână, 3 persoane");
  assert.deepEqual(toLegacy(demo).people, ["bebelus", "astm"]);
  assert.equal(resolveMember(demo, 2).loc?.id, "bucuresti");
});

test("câmpul de vârstă", () => {
  assert.equal(parseAge("", "ani"), undefined);
  assert.equal(parseAge(" 29 ", "ani"), 348);
  assert.equal(parseAge("4", "luni"), 4);
  assert.equal(parseAge("4,5", "ani"), null);
  assert.equal(parseAge("-1", "ani"), null);
  assert.equal(parseAge("121", "ani"), null);
});

test("rândul de sub nume", () => {
  assert.equal(memberDetails({}), "");
  assert.equal(memberDetails({ luni: 4 }), "4 luni");
  assert.equal(memberDetails({ luni: 396, astm: true, alergii: ["arahide"], loc: BUCURESTI }), "33 de ani, astm, alergie la arahide, în București");
  assert.equal(memberDetails({ sarcina: true, alergii: ["lapte", "oua"], apa: ["imbuteliata"] }), "însărcinată, alergie la lapte și ouă, apă îmbuteliată");
});

test("„Locul meu” vede doar cine stă acolo, cu apa lui", () => {
  const demo = demoFamily([STOENESTI, BUCURESTI]);
  assert.deepEqual(atHome(demo).membri.map((m) => m.nume), ["Maria", "Luca"]);
  assert.deepEqual(toLegacy(atHome(demo)), { household: { fantana: true, vulnerabil: true }, people: ["bebelus"] }, "astmul lui Andrei e în București");
  assert.equal(homeSummary(demo), "Stoenești, Olt, apă din fântână, cu bebeluș");
  assert.equal(homeSummary({ loc: STOENESTI, apa: ["robinet"], membri: [{ luni: 400 }, {}] }), "Stoenești, Olt, apă de la robinet, 2 persoane");
  assert.equal(homeSummary({ loc: STOENESTI, apa: [], membri: [{ sarcina: true }, { astm: true }, { sub1: true }] }), "Stoenești, Olt, cu bebeluș, gravidă și astmatic");
  assert.equal(homeSummary({ loc: STOENESTI, apa: [], membri: [] }), "Stoenești, Olt");
  const own: Family = { loc: STOENESTI, apa: ["robinet"], membri: [{ apa: ["fantana"] }] };
  assert.equal(toLegacy(atHome(own)).household.fantana, true, "fântâna unui om din casă contează");
});

test("bifarea apei păstrează ordinea listei", () => {
  assert.deepEqual(toggleWater([], "izvor"), ["izvor"]);
  assert.deepEqual(toggleWater(["izvor"], "robinet"), ["robinet", "izvor"]);
  assert.deepEqual(toggleWater(["robinet", "izvor"], "robinet"), ["izvor"]);
});
