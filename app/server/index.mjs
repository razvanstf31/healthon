// Serverul demo-ului: aplicația din dist/ și scanarea. Pozele stau doar în memorie și se uită după răspuns.
// Pornire: npm run demo   (PORT=4180 implicit; GROQ_API_KEY opțional, în app/.env.local)
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { cifraControlOk, citesteCoduri, citesteGS1, codProdus } from './cod.mjs'
import { cardEticheta, citesteEticheta } from './eticheta.mjs'
import { farfurie, pregatesteFarfuria } from './farfurie.mjs'
import { potriveste, SURSA_MED } from './medicamente.mjs'
import { cautaProdus } from './produse.mjs'
import { citesteText, pregatesteText } from './text.mjs'

const APP = fileURLToPath(new URL('..', import.meta.url)), DIST = join(APP, 'dist'), MAX = 12e6
if (existsSync(join(APP, '.env.local'))) process.loadEnvFile(join(APP, '.env.local'))

class Gresit extends Error {}
async function poza(req) {
  const b = []; let n = 0
  for await (const c of req) { n += c.length; if (n > MAX) throw new Gresit('Poza e prea mare.'); b.push(c) }
  try {
    const { data, info } = await sharp(Buffer.concat(b), { limitInputPixels: 6e7 }).rotate().resize(2000, 2000, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true })
    return { jpeg: data, h: info.height }
  } catch { throw new Gresit('Nu am putut citi poza.') }
}

const medicamentDin = async (p, coduri) => {
  const gs1 = coduri.filter(c => /DataMatrix/i.test(c.format)).map(c => citesteGS1(c.text)).find(g => g.expira || g.gtin)
  let r = potriveste(await citesteText(p.jpeg, p.h))
  if (!r.gasit || !r.sigur) for (const grade of [90, 270, 180]) { // cutia poate fi întoarsă
    const q = await sharp(p.jpeg).rotate(grade).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true })
    const alt = potriveste(await citesteText(q.data, q.info.height))
    if (alt.gasit && (!r.gasit || alt.scor > r.scor)) r = alt
    if (r.sigur) break
  }
  return { tip: 'medicament', ...r, expira: gs1?.expira ?? null, expirat: gs1?.expira ? gs1.expira < new Date().toISOString().slice(0, 10) : null, lot: gs1?.lot ?? null, sursa: SURSA_MED }
}

export async function scaneaza(tip, p) {
  if (tip === 'farfurie') return farfurie(p.jpeg)
  if (tip === 'eticheta') return { tip: 'produs', gasit: true, produs: cardEticheta(citesteEticheta(await citesteText(p.jpeg, p.h))) }
  const coduri = await citesteCoduri(p.jpeg)
  if (tip === 'medicament') return medicamentDin(p, coduri)
  const cod = codProdus(coduri)
  if (cod) return { tip: 'produs', gasit: true, produs: await cautaProdus(cod) }
  if (coduri.some(c => /DataMatrix/i.test(c.format) && citesteGS1(c.text).gtin)) return medicamentDin(p, coduri)
  return { tip: 'produs', gasit: false }
}

const TIP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' }
const trimite = (res, cod, obiect) => { res.writeHead(cod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obiect)) }

export const server = createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x')
  try {
    if (u.pathname === '/api/scan' && req.method === 'POST') {
      const tip = u.searchParams.get('tip')
      if (!['produs', 'medicament', 'eticheta', 'farfurie'].includes(tip)) return trimite(res, 400, { eroare: 'Tip necunoscut.' })
      return trimite(res, 200, await scaneaza(tip, await poza(req)))
    }
    if (u.pathname === '/api/produs' && req.method === 'GET') {
      const cod = (u.searchParams.get('cod') ?? '').replace(/\s/g, '')
      if (!cifraControlOk(cod)) return trimite(res, 400, { eroare: 'Codul nu pare corect. Verifică cifrele de sub liniuțe.' })
      return trimite(res, 200, { tip: 'produs', gasit: true, produs: await cautaProdus(cod) })
    }
    if (u.pathname === '/api/stare') return trimite(res, 200, { farfurieOnline: !!process.env.GROQ_API_KEY })
    if (u.pathname.startsWith('/api/')) return trimite(res, 404, { eroare: 'Nu există.' })
    const f = normalize(join(DIST, decodeURIComponent(u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname)))
    if (!f.startsWith(DIST + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('Nu există.') }
    res.writeHead(200, { 'Content-Type': TIP[extname(f)] ?? 'application/octet-stream', 'Cache-Control': f.includes(`${sep}assets${sep}`) ? 'max-age=31536000, immutable' : 'no-cache' })
    createReadStream(f).pipe(res)
  } catch (e) {
    if (e instanceof Gresit) return trimite(res, 400, { eroare: e.message })
    console.error(e)
    if (!res.headersSent) trimite(res, 500, { eroare: 'Ceva n-a mers la noi. Încearcă din nou.' })
  }
})

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +(process.env.PORT || 4180)
  console.log('Text:', await pregatesteText())
  await pregatesteFarfuria()
  console.log('Farfurie:', process.env.GROQ_API_KEY ? 'Groq, cu rezervă locală' : 'local (fără GROQ_API_KEY)')
  server.listen(port, '0.0.0.0', () => {
    console.log(`http://localhost:${port}`)
    for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`pe telefon: http://${a.address}:${port}/scan.html`)
  })
}
