// Coduri de bare și Data Matrix, citite local cu ZXing (fără net, fără cheie).
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'

const wasm = readFileSync(createRequire(import.meta.url).resolve('zxing-wasm/reader/zxing_reader.wasm'))
prepareZXingModule({ overrides: { wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) } })

export async function citesteCoduri(jpeg) {
  const r = await readBarcodes(new Uint8Array(jpeg), {
    formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'DataMatrix', 'Code128', 'Code39'], tryHarder: true, maxNumberOfSymbols: 8,
  })
  return r.filter(c => c.isValid).map(c => ({ format: c.format, text: new TextDecoder('latin1').decode(c.bytes) || c.text }))
}

export function cifraControlOk(cod) {
  if (!/^\d{8}$|^\d{12,14}$/.test(cod)) return false
  const c = [...cod].map(Number), control = c.pop()
  return (10 - c.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === control
}

export const codProdus = coduri =>
  coduri.find(c => /^(EAN|UPC)/i.test(c.format) && cifraControlOk(c.text.trim()))?.text.trim() ?? null

// Data Matrix de pe cutiile de medicamente (GS1): 01 = GTIN, 17 = expirare, 10 = lot, 21 = serie.
// Seria e unică pentru fiecare cutie, deci nu o întoarcem niciodată.
export function citesteGS1(text) {
  let s = text.replace(/^\](d2|C1|Q3|e0)/, '').replace(/^\x1d/, ''), out = {}
  if (/^\(\d{2}\)/.test(s)) {
    for (const [, ai, v] of s.matchAll(/\((\d{2,4})\)([^(]*)/g)) pune(ai, v)
    return out
  }
  while (s.length > 2) {
    const ai = s.slice(0, 2), fix = { '01': 14, 17: 6, 11: 6, 15: 6 }[ai]
    if (fix) { pune(ai, s.slice(2, 2 + fix)); s = s.slice(2 + fix).replace(/^\x1d/, ''); continue }
    const lung = /^7\d\d/.test(s) ? 3 : 2
    if (!['10', '21', '24'].includes(ai) && lung === 2) break
    const g = s.indexOf('\x1d'), v = s.slice(lung, g < 0 ? undefined : g)
    pune(s.slice(0, lung), v)
    if (g < 0) break
    s = s.slice(g + 1)
  }
  return out
  function pune(ai, v) {
    if (ai === '01' && cifraControlOk(v)) out.gtin = v
    if (ai === '10' && v && v.length <= 20) out.lot = v
    if (ai === '17' && /^\d{6}$/.test(v)) {
      const an = 2000 + +v.slice(0, 2), luna = +v.slice(2, 4), zi = +v.slice(4, 6)
      if (luna < 1 || luna > 12 || zi > 31) return
      out.expira = new Date(Date.UTC(an, zi ? luna - 1 : luna, zi || 0)).toISOString().slice(0, 10) // ziua 00 = ultima din lună
    }
  }
}
