// Textul din poză, citit local: Vision pe macOS, altfel Tesseract. Pozele nu pleacă de pe calculator.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const ruleaza = promisify(execFile)
export const MODELE = fileURLToPath(new URL('./modele', import.meta.url))
const BIN = join(MODELE, 'citeste')
let lucrator

export async function pregatesteText() {
  mkdirSync(MODELE, { recursive: true })
  if (process.platform === 'darwin' && !process.env.FARA_VISION) {
    try {
      if (!existsSync(BIN)) await ruleaza('swiftc', ['-O', fileURLToPath(new URL('./citeste.swift', import.meta.url)), '-o', BIN], { timeout: 120000 })
      return 'Vision (macOS)'
    } catch (e) { console.warn('Vision nu e disponibil, trec pe Tesseract:', e.message.split('\n')[0]) }
  }
  await tesseract()
  return 'Tesseract'
}

async function tesseract() {
  lucrator ??= (async () => {
    const { createWorker } = await import('tesseract.js')
    const w = await createWorker(['ron', 'eng'], 1, { cachePath: MODELE })
    await w.setParameters({ tessedit_pageseg_mode: '11' })
    return w
  })()
  return lucrator
}

// -> [{ t: text, c: încredere 0-1, h: înălțimea rândului față de poză }]
export async function citesteText(jpeg, inaltime) {
  if (process.platform === 'darwin' && !process.env.FARA_VISION && existsSync(BIN)) {
    const dir = await mkdtemp(join(tmpdir(), 'scan-'))
    try {
      await writeFile(join(dir, 'p.jpg'), jpeg)
      const { stdout } = await ruleaza(BIN, [join(dir, 'p.jpg')], { timeout: 20000, maxBuffer: 8e6 })
      return JSON.parse(stdout)
    } finally { await rm(dir, { recursive: true, force: true }) }
  }
  const { data } = await (await tesseract()).recognize(jpeg, {}, { blocks: true })
  return (data.blocks ?? []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
    .map(l => ({ t: l.text.trim(), c: l.confidence / 100, h: (l.bbox.y1 - l.bbox.y0) / inaltime })).filter(l => l.t && l.c > .3)
}

const CHIR = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y', І: 'I', Л: 'L', И: 'N' }
export const simplu = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  .replace(/[А-ЯІ]/g, x => CHIR[x] ?? ' ').replace(/\|/g, 'I').replace(/[^A-Z0-9%.,+/ ]+/g, ' ').replace(/\s+/g, ' ').trim()
