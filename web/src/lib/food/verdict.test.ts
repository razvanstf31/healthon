import assert from "node:assert/strict";
import { test } from "node:test";
import { judge } from "./verdict.ts";

// Eugenia Original (5941006101566), câmpurile din răspunsul Open Food Facts din 17.12.2026.
const eugenia = {
  product_name: "Eugenia Original",
  nova_group: 4,
  nutrient_levels: { fat: "moderate", salt: "moderate", "saturated-fat": "high", sugars: "high" },
  additives_n: 2,
  additives_tags: ["en:e500", "en:e500ii", "en:e503", "en:e503i"],
  nutriments: { sugars_100g: 34.5, "saturated-fat_100g": 9.9, salt_100g: 0.5, fiber_100g: 3.3, proteins_100g: 5.7, "energy-kcal_100g": 476 },
  nutriscore_grade: "e",
} as const;

test("NOVA 4: slab, ultraprocesat; rândurile ca în datele echipei (demo/date.json)", () => {
  const result = judge(eugenia);
  assert.ok(result);
  assert.equal(result.verdict.level, "ridicat");
  assert.equal(result.verdict.title, "Slab, ultraprocesat");
  assert.equal(result.verdict.action, "Păstrează-l pentru ocazii rare.");
  assert.equal(result.verdict.certainty, "măsurat");
  assert.deepEqual(result.minuses, ["34,5 g zahăr la 100 g", "9,9 g grăsimi saturate la 100 g", "Ultraprocesat (NOVA 4)"]);
  assert.deepEqual(result.pluses, ["3,3 g fibre la 100 g"]); // 5,7 g proteine la 476 kcal e sub 12% din energie
  assert.deepEqual(result.neutral, ["2 aditivi (E500, E503)", "Nutri-Score E (scala A–E)"]);
});

test("un singur nutrient „mult” → acceptabil; două → slab", () => {
  const one = judge({ nova_group: 3, nutrient_levels: { sugars: "low", salt: "high", "saturated-fat": "moderate" } });
  assert.equal(one?.verdict.level, "moderat");
  assert.equal(one?.verdict.why, "Are sare multă.");
  assert.deepEqual(one?.minuses, ["sare multă"]); // fără cantitate: doar cuvântul
  const two = judge({ nutrient_levels: { sugars: "high", salt: "high", "saturated-fat": "low" } });
  assert.equal(two?.verdict.level, "ridicat");
  assert.equal(two?.verdict.title, "Slab");
  assert.equal(two?.verdict.why, "Are zahăr mult și sare multă.");
});

test("bun doar când toate trei sunt cunoscute și niciunul nu e „mult”", () => {
  const good = judge({
    nova_group: 1,
    nutrient_levels: { sugars: "low", salt: "low", "saturated-fat": "low" },
    additives_n: 0,
    nutriments: { salt_100g: 0.107, fiber_100g: 7, proteins_100g: 13, "energy-kcal_100g": 350 },
  });
  assert.equal(good?.verdict.level, "scazut");
  assert.deepEqual(good?.pluses, ["puțin zahăr", "0,11 g sare la 100 g", "puține grăsimi saturate", "7 g fibre la 100 g", "13 g proteine la 100 g"]);
  assert.deepEqual(good?.neutral, ["fără aditivi"]);
  assert.deepEqual(good?.minuses, []);
});

test("date incomplete: necunoscut, fără certitudine, fără nimic ghicit", () => {
  const partial = judge({ nutrient_levels: { sugars: "low" }, nutriscore_grade: "unknown" });
  assert.equal(partial?.verdict.level, "necunoscut");
  assert.equal(partial?.verdict.certainty, undefined);
  assert.deepEqual(partial?.minuses, []);
  assert.deepEqual(partial?.pluses, ["puțin zahăr"]);
  assert.deepEqual(partial?.neutral, []);
});

test("fără NOVA, nutrienți sau ingrediente: nimic de judecat", () => {
  assert.equal(judge({ product_name: "biscuiți cu aroma de vanilie", nutrient_levels: {}, nutriscore_grade: "unknown" }), null);
  // Doar valori nutriționale, fără nivelurile calculate de Open Food Facts: tot „nu avem date”.
  assert.equal(judge({ nutriments: { sugars_100g: 34, fat_100g: 13 } }), null);
});

test("grăsimile totale nu contează; 20+ aditivi primesc „de”", () => {
  const nuts = judge({ nutrient_levels: { fat: "high", sugars: "low", salt: "low", "saturated-fat": "moderate" } });
  assert.equal(nuts?.verdict.level, "scazut");
  assert.deepEqual(judge({ additives_n: 21 })?.neutral, ["21 de aditivi"]);
  assert.deepEqual(judge({ additives_n: 1, additives_tags: ["en:e330"] })?.neutral, ["1 aditiv (E330)"]);
});
