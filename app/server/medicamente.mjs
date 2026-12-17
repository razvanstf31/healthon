// De la textul de pe cutie la medicamentul din Nomenclatorul ANMDMR. Totul local.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { simplu } from './text.mjs'

const { actualizat, medicamente } = JSON.parse(gunzipSync(readFileSync(new URL('./date/medicamente.json.gz', import.meta.url))))
const CUVINTE = s => simplu(s).split(/[^A-Z0-9]+/).filter(Boolean)
const FORMA = /^(MG|ML|G|MCG|UI|MEQ|MMOL|COMPR|COMPRIMATE|CAPSULE|SIROP|SOLUTIE|CREMA|GEL|UNGUENT|PENTRU|COPII|ADULTI|CU|DE|SI|PLUS|THE|FOR|AROMA)$/

const L = medicamente.map(m => {
  const [nume] = m.nume.split(/\s(?=\d+([.,]\d+)?\s?(mg|g|ml|mcg|micrograme|UI|%|MBq|mmol))/i)
  const cuv = CUVINTE(nume).filter(w => !/^\d+$/.test(w) && w.length > 1)
  return { m, cap: cuv[0] ?? '', cuv: [...new Set(cuv)], conc: new Set(m.nume.match(/\d+(?:[.,]\d+)?(?=\s?(?:mg|g|ml|mcg|micrograme|UI|%))/gi) ?? []),
    dci: CUVINTE((m.dci ?? '').replace(/\+/g, ' ')).map(w => w.replace(/(IUM|UM|AS|I)$/, '')).filter(w => w.length >= 5) }
})
// Numele în română ale substanțelor frecvente. Restul rămân cu denumirea oficială, în latină.
const RO = { IBUPROFENUM: 'ibuprofen', PARACETAMOLUM: 'paracetamol', 'ACIDUM ACETYLSALICYLICUM': 'acid acetilsalicilic', DICLOFENACUM: 'diclofenac', AMBROXOLUM: 'ambroxol', ACETYLCYSTEINUM: 'acetilcisteină',
  BENZYDAMINUM: 'benzidamină', XYLOMETAZOLINUM: 'xilometazolină', OXYMETAZOLINUM: 'oximetazolină', LOPERAMIDUM: 'loperamid', PSEUDOEPHEDRINUM: 'pseudoefedrină', PHENYLEPHRINUM: 'fenilefrină', BROMHEXINUM: 'bromhexin',
  FLURBIPROFENUM: 'flurbiprofen', LORATADINUM: 'loratadină', CETIRIZINUM: 'cetirizină', CLOTRIMAZOLUM: 'clotrimazol', NICOTINUM: 'nicotină', MINOXIDILUM: 'minoxidil', CAFEINUM: 'cafeină', AMBAZONUM: 'ambazonă',
  PANCREATINUM: 'pancreatină', CHLORPHENAMINUM: 'clorfenamină', 'ACIDUM ASCORBICUM': 'vitamina C', DROTAVERINUM: 'drotaverină', BISACODYLUM: 'bisacodil', PROPYPHENAZONUM: 'propifenazonă', GUAIFENESINUM: 'guaifenesină',
  SIMETHICONUM: 'simeticonă', TERBINAFINUM: 'terbinafină', AMOXICILLINUM: 'amoxicilină', 'ACIDUM CLAVULANICUM': 'acid clavulanic', 'METAMIZOLUM NATRICUM': 'metamizol sodic', OMEPRAZOLUM: 'omeprazol', PANTOPRAZOLUM: 'pantoprazol',
  METFORMINUM: 'metformin', ATORVASTATINUM: 'atorvastatină', ENALAPRILUM: 'enalapril', AMLODIPINUM: 'amlodipină', BISOPROLOLUM: 'bisoprolol', SILDENAFILUM: 'sildenafil', AZITHROMYCINUM: 'azitromicină',
  METHYLPREDNISOLONUM: 'metilprednisolon', NAPROXENUM: 'naproxen', KETOPROFENUM: 'ketoprofen' }
const FARA = /^(COMBINATII|HOMEOPATE|PLANTE|DIVERSE)$/
export const substante = dci => String(dci ?? '').replace(/^COMBINATII\s*\((.*)\)$/, '$1').split(/\+/).map(s => s.trim()).filter(s => s && !FARA.test(s) && !s.startsWith('PLANTE')).map(s => RO[s] ?? s.toLowerCase())

const DCI = [...new Set(medicamente.flatMap(m => String(m.dci ?? '').replace(/^COMBINATII\s*\((.*)\)$/, '$1').split('+').map(s => s.trim())))]
  .filter(s => /^[A-Z]{9,}$/.test(s) && !FARA.test(s)).map(s => ({ s, rad: s.replace(/(IUM|UM)$/, '') })).filter(d => d.rad.length >= 8)
// Cutii din alte țări: marca nu e în nomenclator, dar substanța scrisă pe cutie poate fi.
function doarSubstanta(cuvinte) {
  let b = null
  for (const d of DCI) for (const w of cuvinte) {
    const k = w.startsWith(d.rad) ? 0 : distanta(w.slice(0, d.rad.length), d.rad, 1)
    if (k <= 1 && (!b || k < b.k || k === b.k && d.rad.length > b.d.rad.length)) b = { d, k }
  }
  return b && { gasit: true, sigur: b.k === 0, doarSubstanta: true, scor: .8, optiuni: [{ nume: null, dci: b.d.s, substante: substante(b.d.s), reteta: 'necunoscut' }] }
}
const frecventa = new Map()
for (const x of L) for (const w of new Set(x.cuv)) frecventa.set(w, (frecventa.get(w) ?? 0) + 1)
const greutate = w => Math.min(1, 1.6 / Math.log2(2 + (frecventa.get(w) ?? 1)))

export function distanta(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let r = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const n = [i]
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1]))
    if (Math.min(...n) > max) return max + 1
    r = n
  }
  return r[b.length]
}
const toleranta = w => w.length >= 9 ? 2 : w.length >= 6 ? 1 : 0

export function potriveste(randuri) {
  const poza = []
  for (const r of randuri) for (const w of CUVINTE(r.t)) if (w.length > 1) poza.push({ w, h: r.h })
  const hmax = Math.max(...poza.filter(x => x.w.length >= 4).map(x => x.h), 1e-6)
  const memo = new Map()
  const gaseste = w => {
    if (memo.has(w)) return memo.get(w)
    const tol = toleranta(w); let best = null
    for (const x of poza) {
      const d = x.w === w ? 0 : tol ? distanta(x.w, w, tol) : 9
      if (d <= tol) { const s = (1 - d * .25) * (.45 + .55 * Math.min(1, x.h / hmax)); if (!best || s > best.s) best = { s, d } }
    }
    memo.set(w, best); return best
  }
  const numere = new Set(randuri.flatMap(r => simplu(r.t).match(/\d+(?:[.,]\d+)?/g) ?? []))
  const R = []
  for (const x of L) {
    if (x.cap.length < 4 || FORMA.test(x.cap)) continue
    const cap = gaseste(x.cap); if (!cap) continue
    let s = cap.s * greutate(x.cap) * 2, lipsa = 0
    for (const w of x.cuv.slice(1)) { const g = gaseste(w); if (g) s += g.s * .5; else if (!FORMA.test(w)) lipsa += .35 }
    const dci = x.dci.length ? x.dci.filter(d => d !== x.cap && poza.some(p => p.w.startsWith(d.slice(0, 7)) || distanta(p.w.slice(0, d.length), d, 1) <= 1)).length / x.dci.length : 0
    const conc = x.conc.size ? [...x.conc].filter(c => numere.has(c)).length / x.conc.size : 0
    R.push({ x, s: s - Math.min(lipsa, 1) + dci * .8 + conc * .6, cap, dci })
  }
  R.sort((a, b) => b.s - a.s || a.x.m.nume.length - b.x.m.nume.length)
  if (!R.length || R[0].s < .9) return doarSubstanta(poza.map(x => x.w)) ?? { gasit: false, optiuni: [] }
  const top = R[0], aproape = R.filter(r => r.s > top.s - .25)
  // sigur = substanța activă e aceeași la toți candidații apropiați, iar numele s-a citit bine
  const aceeasi = new Set(aproape.map(r => r.x.m.dci)).size === 1
  const sigur = aceeasi && top.cap.d <= 1 && (top.dci > 0 || top.cap.s > .6) && top.s >= 1.2
  const unice = new Map(); for (const r of aproape) if (!unice.has(r.x.m.nume)) unice.set(r.x.m.nume, r)
  return { gasit: true, sigur, numeExact: unice.size === 1, scor: +top.s.toFixed(2), optiuni: [...unice.values()].slice(0, 4).map(r => fisa(r.x.m)) }
}

function fisa(m) {
  const cu = m.prescriptie.some(p => p !== 'OTC'), fara = m.prescriptie.includes('OTC')
  return { nume: m.nume, dci: m.dci, substante: substante(m.dci), 
    reteta: !m.prescriptie.length ? 'necunoscut' : cu && fara ? 'depinde de ambalaj' : cu ? 'cu rețetă' : 'fără rețetă' }
}
export const SURSA_MED = `Nomenclatorul ANMDMR, ${actualizat.replace(/\.(\d\d)$/, '.20$1')}`
