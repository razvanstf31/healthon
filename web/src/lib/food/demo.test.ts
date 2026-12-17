import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fromDemo, type DemoProduct } from "./demo.ts";

// Sursa din repo; web/public/data/date.json e doar copia ei.
const { produse } = JSON.parse(readFileSync(new URL("../../../../demo/date.json", import.meta.url), "utf8")) as { produse: DemoProduct[] };
const byCode = (code: string) => fromDemo(produse.find((p) => p.cod === code)!);

test("Eugenia din datele echipei: slab → ridicat, textele neschimbate, alternativele păstrate", () => {
  const result = byCode("5941006101566");
  assert.equal(result.status, "found");
  if (result.status !== "found") return;
  assert.equal(result.verdict.level, "ridicat");
  assert.equal(result.verdict.title, "Slab · ultraprocesat");
  assert.ok(result.minuses.includes("34,5 g zahăr la 100 g"));
  assert.ok(result.neutral.includes("Nutri-Score E (scala A–E)"));
  assert.equal(result.better.length, 2);
  assert.equal(result.source, "Open Food Facts (ODbL), date precalculate 17.12.2026");
});

test("produsul fără date: ecranul principal cu textele echipei", () => {
  const result = byCode("5948539411612");
  assert.equal(result.status, "no_data");
  if (result.status !== "no_data") return;
  assert.equal(result.message, "Fotografiază lista de ingrediente și ne ajuți să îl completăm.");
  assert.equal(result.button, "Fotografiază eticheta");
});

test("un nivel necunoscut din fișier nu devine niciodată „bun”", () => {
  const result = fromDemo({ cod: "1", nume: "x", are_date: true, verdict: { nivel: "altceva", titlu: "?" } });
  assert.equal(result.status === "found" && result.verdict.level, "necunoscut");
});
