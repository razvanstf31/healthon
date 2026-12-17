// Cod de bare -> produs: întâi lista noastră, apoi Open Food Facts pe net (gratis, fără cheie). Trimitem doar codul.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const { campuri, produse } = JSON.parse(gunzipSync(readFileSync(new URL('./date/produse.json.gz', import.meta.url))))
const local = cod => { const p = produse[cod.replace(/^0+/, '')]; return p && Object.fromEntries(campuri.map((c, i) => [c, p[i]])) }

const NOTE = 'abcde', peFel = {}
for (const p of Object.values(produse)) if (p[1] && p[8]) (peFel[p[8]] ??= []).push(NOTE.indexOf(p[1]))

const numar = v => Number.isFinite(+v) && v !== null && v !== '' ? +(+v).toFixed(2) : null
export function dinOFF(p) {
  const n = p.nutriments ?? {}, t = p.categories_tags ?? []
  return {
    nume: p.product_name || null, nutriscore: NOTE.includes(p.nutriscore_grade ?? '-') ? p.nutriscore_grade : null, nova: [1, 2, 3, 4].includes(+p.nova_group) ? +p.nova_group : null,
    aditivi: (p.additives_tags ?? []).map(a => a.replace(/^en:/, '').toUpperCase()).filter(a => /^E\d+/.test(a)),
    zahar: numar(n.sugars_100g), sare: numar(n.salt_100g), grasimi_saturate: numar(n['saturated-fat_100g']), fibre: numar(n.fiber_100g),
    fel: null, bautura: +t.includes('en:beverages'),
  }
}

async function pePeNet(cod) {
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${cod}.json?fields=product_name,nutriscore_grade,nova_group,additives_tags,categories_tags,nutriments`,
      { headers: { 'User-Agent': 'expozom-demo/0.1' }, signal: AbortSignal.timeout(4000) })
    if (!r.ok) return null
    const j = await r.json()
    return j.status === 1 ? dinOFF(j.product) : null
  } catch { return null }
}

const complet = p => !!(p?.nutriscore && p?.nova)
export async function cautaProdus(cod, net = pePeNet) {
  const a = local(cod)
  if (complet(a)) return card(cod, a, 'lista salvată')
  const b = await net(cod)
  if (!a && !b) return card(cod, null)
  // păstrăm ce știam deja și completăm doar golurile
  const p = { ...(b ?? {}) }
  for (const [k, v] of Object.entries(a ?? {})) if (v !== null && v !== undefined && (p[k] === null || p[k] === undefined || k === 'fel')) p[k] = v
  return card(cod, p, b ? 'online' : 'lista salvată')
}

const ro = v => String(v).replace('.', ',')
const mare = (v, prag) => v !== null && v !== undefined && v > prag && v <= 100
// Pragurile pentru „mult” sunt cele din semaforul nutrițional britanic (FSA), la 100 g sau 100 ml.
export function card(cod, p, unde) {
  const baza = { cod, nume: p?.nume ?? '', brand: '', fel: p?.fel ?? 'Produsul tău', sursa: 'Open Food Facts (ODbL)' }
  if (!p || (!p.nutriscore && !p.nova)) return { ...baza, are_date: false, cunoscut: !!p, verdict: { nivel: 'necunoscut', titlu: 'Nu avem date încă' }, mesaj: 'Fotografiază lista de ingrediente și o citim acum.', buton: 'Fotografiază eticheta' }
  const b = !!p.bautura, u = b ? '100 ml' : '100 g', nota = p.nutriscore?.toUpperCase()
  const bun = nota ? { A: 'Bun', B: 'Bun', C: 'Mediu', D: 'Slab', E: 'Slab' }[nota] : null
  const proc = { 1: 'neprocesat sau puțin procesat', 2: 'ingredient de gătit', 3: 'procesat', 4: 'ultraprocesat' }[p.nova]
  const minusuri = [], plusuri = [], neutre = []
  if (mare(p.zahar, b ? 11.25 : 22.5)) minusuri.push(`${ro(p.zahar)} g zahăr la ${u}`)
  if (mare(p.grasimi_saturate, b ? 2.5 : 5)) minusuri.push(`${ro(p.grasimi_saturate)} g grăsimi saturate la ${u}`)
  if (mare(p.sare, b ? .75 : 1.5)) minusuri.push(`${ro(p.sare)} g sare la ${u}`)
  if (p.nova === 4) minusuri.push('Ultraprocesat (NOVA 4)')
  if (mare(p.fibre, 2.99)) plusuri.push(`${ro(p.fibre)} g fibre la ${u}`)
  if (p.nova === 1) plusuri.push('Neprocesat sau puțin procesat (NOVA 1)')
  const E = [...new Set((p.aditivi ?? []).map(a => a.replace(/^(E\d+).*/, '$1')))]
  if (E.length) neutre.push(`${E.length === 1 ? 'Un aditiv' : `${E.length} aditivi`}: ${E.slice(0, 6).join(', ')}${E.length > 6 ? '…' : ''}`)
  const g = p.fel && peFel[p.fel]
  if (g?.length >= 30 && nota) {
    const mai = Math.round(g.filter(x => x < NOTE.indexOf(p.nutriscore)).length / g.length * 10)
    if (mai > 0) neutre.push(`Cam ${mai} din 10 produse de același fel (${p.fel.toLowerCase()}) au o notă mai bună.`)
  }
  if (!nota) neutre.push('Nu avem Nutri-Score pentru el.')
  if (!p.nova) neutre.push('Nu știm cât de procesat e.')
  return { ...baza, are_date: true, verdict: { nivel: bun === 'Slab' || (!bun && p.nova === 4) ? 'slab' : bun === 'Bun' ? 'bun' : 'mediu', titlu: [bun, proc].filter(Boolean).join(' · ').replace(/^./, x => x.toUpperCase()) },
    minusuri, plusuri, neutre, nutriscore: nota ?? null, nova: p.nova ?? null, unde }
}
