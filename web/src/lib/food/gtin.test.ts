import assert from "node:assert/strict";
import { test } from "node:test";
import { expandUpcE, isValidGtin, manualCodeHint, readScan, toLookupCode } from "./gtin.ts";

test("cifra de control GS1", () => {
  assert.equal(isValidGtin("5941006101566"), true); // Eugenia, EAN-13
  assert.equal(isValidGtin("5941006101567"), false);
  assert.equal(isValidGtin("80177173"), true); // EAN-8
  assert.equal(isValidGtin("642108847691"), true); // UPC-A
  assert.equal(isValidGtin("12345"), false);
  assert.equal(isValidGtin("59410061015a6"), false);
});

test("UPC-E se extinde la UPC-A", () => {
  assert.equal(expandUpcE("01234565"), "012345000065");
  assert.equal(expandUpcE("04252614"), "042100005264");
  assert.equal(expandUpcE("21234565"), null);
});

test("codul ajunge în forma din Open Food Facts", () => {
  assert.equal(toLookupCode("5941006101566"), "5941006101566");
  assert.equal(toLookupCode(" 5941 0061 01566 "), "5941006101566");
  assert.equal(toLookupCode("642108847691"), "0642108847691");
  assert.equal(toLookupCode("05941006101566"), "5941006101566");
  assert.equal(toLookupCode("00000080177173"), "80177173");
  assert.equal(toLookupCode("01234565", "upc_e"), "0012345000065");
  assert.equal(toLookupCode("04252614"), "0042100005264"); // scris de mână: nu trece ca EAN-8, trece ca UPC-E
  assert.equal(toLookupCode("01234565"), "01234565"); // trece ca EAN-8: la ambiguitate câștigă EAN-8
  assert.equal(toLookupCode("5941006101567"), null);
  assert.equal(toLookupCode("../../etc"), null);
});

test("QR: GS1 Digital Link sau cifre; altfel nu e cod de produs", () => {
  assert.deepEqual(readScan("https://id.gs1.org/01/05941006101566/10/LOT42", "qr_code"), { code: "5941006101566" });
  assert.deepEqual(readScan("5941006101566", "qr_code"), { code: "5941006101566" });
  assert.deepEqual(readScan("https://exemplu.ro/meniu", "qr_code"), { error: "qr" });
  assert.deepEqual(readScan("WIFI:S:casa;T:WPA;P:parola;;", "qr_code"), { error: "qr" });
  assert.deepEqual(readScan("https://id.gs1.org/01/05941006101567", "qr_code"), { error: "qr" });
  assert.deepEqual(readScan("5941006101566", "ean_13"), { code: "5941006101566" });
  assert.equal(readScan("5941006101567", "ean_13"), null); // citire greșită: se ignoră, camera continuă
});

test("motivul pentru un cod scris de mână", () => {
  assert.equal(manualCodeHint(""), null);
  assert.equal(manualCodeHint("5941006101566"), null);
  assert.equal(manualCodeHint("594 1006 101566"), null);
  assert.deepEqual(manualCodeHint("59410"), { text: "Ai scris 5 cifre; codul are 8 sau 13.", wrong: false });
  assert.deepEqual(manualCodeHint("5"), { text: "Ai scris o cifră; codul are 8 sau 13.", wrong: false });
  assert.equal(manualCodeHint("5941006101567")?.wrong, true);
  assert.equal(manualCodeHint("59410a")?.text, "Codul are doar cifre.");
});
