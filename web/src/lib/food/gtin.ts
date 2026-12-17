/** Cifra de control GS1 (modulo 10). Aceeași regulă pentru GTIN-8, -12, -13 și -14, dacă le completăm cu zerouri la 14. */
export function isValidGtin(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = code.padStart(14, "0");
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(digits[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10 === Number(digits[13]);
}

/** UPC-E (8 cifre) → UPC-A (12 cifre). Regula GS1 depinde de ultima cifră din mijloc. */
export function expandUpcE(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null;
  const [a, b, c, d, e, f] = code.slice(1, 7);
  const middle =
    f <= "2" ? `${a}${b}${f}0000${c}${d}${e}` : f === "3" ? `${a}${b}${c}00000${d}${e}` : f === "4" ? `${a}${b}${c}${d}00000${e}` : `${a}${b}${c}${d}${e}0000${f}`;
  return code[0] + middle + code[7];
}

/**
 * Codul valid, în forma în care îl ține Open Food Facts: EAN-8, EAN-13 (UPC-A primește un 0 în față) sau GTIN-14.
 * `null` dacă nu e un cod de produs cu cifra de control corectă.
 */
export function toLookupCode(raw: string, format?: string): string | null {
  let code = raw.replace(/[\s-]/g, "");
  if (format === "upc_e") code = expandUpcE(code) ?? code;
  if (!isValidGtin(code)) {
    // Scris de mână: 8 cifre care nu trec ca EAN-8 pot fi un UPC-E.
    const upcA = expandUpcE(code);
    if (!upcA || !isValidGtin(upcA)) return null;
    code = upcA;
  }
  const gtin14 = code.padStart(14, "0");
  // În GS1, șase zerouri în față marchează un GTIN-8.
  return gtin14.startsWith("000000") ? gtin14.slice(6) : gtin14.startsWith("0") ? gtin14.slice(1) : gtin14;
}

/** GS1 Digital Link: https://domeniu/…/01/{GTIN}/… (cheia AI 01; „gtin” e forma veche, cu litere). */
function digitalLinkGtin(text: string): string | null {
  try {
    const parts = new URL(text).pathname.split("/");
    const key = parts.findIndex((part) => part === "01" || part === "gtin");
    const value = key >= 0 ? (parts[key + 1] ?? "") : "";
    return /^\d{8,14}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

/** Ce scoatem dintr-un cod citit de cameră: un cod de produs, un QR care nu e de produs, sau nimic (citire greșită). */
export function readScan(rawValue: string, format: string): { code: string } | { error: "qr" } | null {
  if (format !== "qr_code") {
    const code = toLookupCode(rawValue, format);
    return code ? { code } : null;
  }
  const text = rawValue.trim();
  const gtin = /^\d{8,14}$/.test(text) ? text : digitalLinkGtin(text);
  const code = gtin ? toLookupCode(gtin) : null;
  return code ? { code } : { error: "qr" };
}

/**
 * De ce nu se poate căuta încă un cod scris de mână, într-o propoziție; `null` când e gol sau bun.
 * `wrong` e o greșeală (cifra de control), nu doar un cod neterminat.
 */
export function manualCodeHint(raw: string): { text: string; wrong: boolean } | null {
  const code = raw.replace(/[\s-]/g, "");
  if (!code || toLookupCode(code)) return null;
  if (!/^\d+$/.test(code)) return { text: "Codul are doar cifre.", wrong: true };
  if ([8, 12, 13, 14].includes(code.length)) return { text: "Ultima cifră nu se potrivește cu celelalte: verifică-le.", wrong: true };
  const count = code.length === 1 ? "o cifră" : `${code.length}${code.length >= 20 ? " de" : ""} cifre`;
  return { text: `Ai scris ${count}; codul are 8 sau 13.`, wrong: false };
}
