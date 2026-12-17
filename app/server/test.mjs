import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writeBarcode } from 'zxing-wasm/full'
import sharp from 'sharp'
import { cifraControlOk, citesteCoduri, citesteGS1, codProdus } from './cod.mjs'
import { citesteEticheta, listaIngrediente } from './eticheta.mjs'
import { dinGrupe, farfurie, sfat, valideaza } from './farfurie.mjs'
import { FELURI } from './feluri.mjs'
import { distanta, potriveste, substante } from './medicamente.mjs'
import { card, cautaProdus } from './produse.mjs'

const cod = async (text, o) => { const r = await writeBarcode(text, o); const b = Buffer.from(await r.image.arrayBuffer()); return sharp(b).flatten({ background: 'white' }).extend({ top: 40, bottom: 40, left: 40, right: 40, background: 'white' }).jpeg().toBuffer() }
const randuri = (...t) => t.map(x => Array.isArray(x) ? { t: x[0], c: 1, h: x[1] } : { t: x, c: 1, h: .03 })

test('cifra de control', () => { assert.ok(cifraControlOk('5941006101566')); assert.ok(cifraControlOk('20006167')); assert.ok(!cifraControlOk('5941006101567')); assert.ok(!cifraControlOk('abc')) })
test('EAN-13 și EAN-8 din poză, și rotite', async () => {
  for (const [c, format] of [['5941006101566', 'EAN13'], ['20006167', 'EAN8']]) {
    const p = await cod(c, { format, scale: 3 })
    for (const g of [0, 90, 12]) assert.equal(codProdus(await citesteCoduri(await sharp(p).rotate(g, { background: 'white' }).blur(.8).jpeg({ quality: 70 }).toBuffer())), c, `${c} rotit ${g}`)
  }
})
test('GS1: expirare, lot, fără serie', () => {
  const a = citesteGS1('010594000000001217270300' + '10LOT42\x1d21SERIE9')
  assert.equal(a.expira, '2027-03-31'); assert.equal(a.lot, 'LOT42'); assert.ok(!JSON.stringify(a).includes('SERIE9'))
  assert.equal(citesteGS1('21SERIE9\x1d1728021510L1').expira, '2028-02-15')
  assert.equal(citesteGS1('(01)05941006101566(17)270300(10)B7(21)X').lot, 'B7')
  assert.deepEqual(citesteGS1('https://exemplu.ro'), {}); assert.deepEqual(citesteGS1('17991399'), {})
})
test('Data Matrix GS1 din poză', async () => {
  const p = await cod('0105941006101566172703001' + '0LOT42\x1d21SERIE9', { format: 'DataMatrix', scale: 5 })
  const g = citesteGS1((await citesteCoduri(p))[0].text)
  assert.deepEqual(g, { gtin: '05941006101566', expira: '2027-03-31', lot: 'LOT42' })
})
test('medicamente: potriviri', () => {
  const n = potriveste(randuri(['NUROFEN', .12], ['200 mg drajeuri', .03], 'Ibuprofen', 'Reckitt Benckiser'))
  assert.ok(n.gasit && n.sigur); assert.match(n.optiuni[0].nume, /^NUROFEN 200/); assert.deepEqual(n.optiuni[0].substante, ['ibuprofen'])
  const v = potriveste(randuri(['VIAGRA', .1], 'Pfizer', ['50 mg', .04], 'sildenafil')); assert.ok(v.sigur); assert.deepEqual(v.optiuni[0].substante, ['sildenafil'])
  const gresit = potriveste(randuri(['PARACETAM0L', .1], ['500 mg', .05])); assert.ok(gresit.gasit); assert.deepEqual(gresit.optiuni[0].substante, ['paracetamol'])
})
test('medicamente: cutie străină, doar substanța', () => {
  const r = potriveste(randuri(['AMOKSICILIN', .18], '500', 'amoxicillinum')); assert.ok(r.doarSubstanta); assert.equal(r.optiuni[0].nume, null); assert.deepEqual(r.optiuni[0].substante, ['amoxicilină'])
  assert.deepEqual(substante('COMBINATII (PARACETAMOLUM+CAFEINUM)'), ['paracetamol', 'cafeină']); assert.deepEqual(substante('HOMEOPATE'), []); assert.deepEqual(substante(null), [])
})
test('medicamente: nu inventează', () => {
  for (const t of [['Lapte integral de vacă', '1 L', 'a se păstra la rece'], ['Eugenia', 'biscuiți cu cremă de cacao'], ['Bună ziua', 'Strada Florilor 12'], []]) assert.ok(!potriveste(randuri(...t)).sigur, t.join(' '))
})
test('distanța', () => { assert.equal(distanta('NUROFEN', 'NUR0FEN', 1), 1); assert.equal(distanta('ABC', 'ABCDEF', 1), 2) })
test('eticheta', () => {
  const r = citesteEticheta(randuri('Ingrediente: făină de grâu, zahăr, sirop de glucoză-fructoză, ulei de palmier,', 'emulsifiant (lecitină din soia E322), arome, agent de afânare E500ii.', 'Valori nutriționale la 100 g: E 2000 kJ'))
  assert.deepEqual(r.semne, ['sirop de glucoză sau fructoză', 'arome', 'emulgatori']); assert.deepEqual(r.aditivi, ['E322', 'E500'])
  assert.deepEqual(citesteEticheta(randuri('Ingrediente: făină de grâu integrală, apă, sare, drojdie')).semne, [])
  assert.equal(listaIngrediente(randuri('A se păstra la loc uscat')), null); assert.ok(!citesteEticheta([]).gasit)
})
test('produse: complet local, necunoscut, completat de pe net', async () => {
  const fara = async () => { throw new Error('nu trebuia net') }
  const p = await cautaProdus('5941006101566', fara); assert.equal(p.verdict.titlu, 'Slab · ultraprocesat'); assert.ok(p.minusuri.some(m => m.includes('34,5 g zahăr')))
  assert.equal((await cautaProdus('5948539411612', async () => null)).are_date, false)
  assert.equal((await cautaProdus('4006381333931', async () => null)).cunoscut, false)
  const n = await cautaProdus('4006381333931', async () => ({ nume: 'X', nutriscore: 'a', nova: 1, aditivi: [], zahar: 1, sare: 0, grasimi_saturate: 0, fibre: 5, fel: null, bautura: 0 }))
  assert.equal(n.verdict.titlu, 'Bun · neprocesat sau puțin procesat')
  assert.equal(card('1', { nume: 'x', nutriscore: null, nova: 4, aditivi: null, zahar: null, sare: null, grasimi_saturate: null, fel: null, bautura: 0 }).verdict.nivel, 'slab')
})
test('farfurie: răspunsul AI e verificat', () => {
  const ok = { este_mancare: true, fel: 'sarmale', siguranta: 'mare', ingrediente_vizibile: ['varză', 3, '<b>x</b>'], legume_sau_fructe: 'putine', prajit: false, dulce: false, mezel: false }
  assert.deepEqual(valideaza(ok).ing, ['varză', 'bx/b']); assert.equal(valideaza(ok).fel, 'Sarmale')
  assert.equal(valideaza({ ...ok, siguranta: '100%' }), null); assert.equal(valideaza({ fel: 'x' }), null); assert.equal(valideaza(null), null); assert.deepEqual(valideaza({ este_mancare: false }), { este_mancare: false })
  for (const f of FELURI) assert.ok(sfat(dinGrupe(f.g)).length > 10, f.nume)
})

test('farfurie: cu cheie întreabă Groq, iar la orice eroare trece pe modelul local', async () => {
  const p = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#c96' } }).withExif({ IFD0: { Copyright: 'SECRET' } }).jpeg().toBuffer()
  let cerere; const raspuns = c => async (url, o) => { cerere = { url, o, j: JSON.parse(o.body) }; return c }
  const bun = JSON.stringify({ este_mancare: true, fel: 'sarmale', siguranta: 'mare', ingrediente_vizibile: ['varză'], legume_sau_fructe: 'putine', prajit: false, dulce: false, mezel: false })
  const r = await farfurie(p, 'cheie', raspuns(Response.json({ choices: [{ message: { content: bun } }] })))
  assert.ok(r.online && r.sigur); assert.equal(r.fel, 'Sarmale'); assert.equal(cerere.o.headers.Authorization, 'Bearer cheie'); assert.equal(cerere.j.model, 'qwen/qwen3.8-27b')
  const trimisa = Buffer.from(cerere.j.messages[0].content[1].image_url.url.split(',')[1], 'base64'), m = await sharp(trimisa).metadata()
  assert.equal(m.width, 1024); assert.equal(m.exif, undefined); assert.ok(!trimisa.includes('SECRET'))
  for (const c of [new Response('', { status: 429 }), Response.json({ choices: [{ message: { content: 'nu e json' } }] }), Response.json({})]) assert.equal((await farfurie(p, 'cheie', raspuns(c))).gasit, false) // modelul local: un dreptunghi maro nu e mâncare
})
