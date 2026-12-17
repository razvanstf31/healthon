import assert from "node:assert/strict";
import { test } from "node:test";
import { householdSummary } from "./household.ts";

const P = "Stoenești, Olt";

test("rândul crește cu fiecare răspuns", () => {
  assert.equal(householdSummary(P, { fantana: null, vulnerabil: null }, []), P);
  assert.equal(householdSummary(P, { fantana: true, vulnerabil: null }, []), `${P}, cu fântână`);
  assert.equal(householdSummary(P, { fantana: true, vulnerabil: true }, ["bebelus"]), `${P}, cu fântână și bebeluș`);
  assert.equal(householdSummary(P, { fantana: true, vulnerabil: true }, ["bebelus", "gravida", "astm"]), `${P}, cu fântână, bebeluș, gravidă și astmatic`);
});

test("după „fără fântână” oamenii primesc propriul „cu”", () => {
  assert.equal(householdSummary(P, { fantana: false, vulnerabil: null }, []), `${P}, fără fântână`);
  assert.equal(householdSummary(P, { fantana: false, vulnerabil: true }, ["bebelus", "astm"]), `${P}, fără fântână, cu bebeluș și astmatic`);
  assert.equal(householdSummary(P, { fantana: null, vulnerabil: true }, ["gravida"]), `${P}, cu gravidă`);
});

test("„nimeni dintre ei” nu adaugă nimic; „Da” fără nume devine „cineva sensibil”", () => {
  assert.equal(householdSummary(P, { fantana: true, vulnerabil: false }, []), `${P}, cu fântână`);
  assert.equal(householdSummary(P, { fantana: true, vulnerabil: true }, []), `${P}, cu fântână și cineva sensibil`);
});
