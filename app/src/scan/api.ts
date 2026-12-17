export type Tip = 'produs' | 'medicament' | 'farfurie' | 'eticheta'
export interface ProdusScanat {
  cod: string; fel?: string; are_date: boolean; verdict: { nivel: string; titlu: string }
  minusuri?: string[]; plusuri?: string[]; neutre?: string[]; nutriscore?: string | null; nova?: number | null
  mesaj?: string; buton?: string; sursa: string
}
export interface Medicament { nume: string | null; substante: string[]; reteta: string }
export type Raspuns =
  | { tip: 'produs'; gasit: boolean; produs?: ProdusScanat }
  | { tip: 'medicament'; gasit: boolean; sigur?: boolean; numeExact?: boolean; doarSubstanta?: boolean; optiuni: Medicament[]; expira: string | null; expirat: boolean | null; sursa: string }
  | { tip: 'farfurie'; gasit: boolean; fel?: string; sigur?: boolean; sfat?: string; vede?: string[]; variante?: { fel: string; sfat: string }[]; sursa: string }

// Micșorăm poza pe telefon: pleacă repede și pe net slab, iar locația din poză (EXIF) dispare.
async function micsoreaza(f: File): Promise<Blob> {
  const url = URL.createObjectURL(f)
  try {
    const img = new Image(); img.src = url; await img.decode()
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((ok, nu) => c.toBlob(b => (b ? ok(b) : nu(new Error('canvas'))), 'image/jpeg', 0.88))
  } finally { URL.revokeObjectURL(url) }
}

async function raspuns(r: Response): Promise<Raspuns> {
  const j = await r.json().catch(() => null)
  if (!r.ok || !j) throw new Error(j?.eroare ?? 'Serverul de scanare nu răspunde. Încearcă din nou.')
  return j as Raspuns
}
const cere = (url: string, init?: RequestInit) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(30000) }).catch(() => { throw new Error('Nu ajung la serverul de scanare. Verifică dacă ești pe același Wi-Fi.') })

export async function scaneaza(tip: Tip, f: File): Promise<Raspuns> {
  const poza = await micsoreaza(f).catch(() => { throw new Error('Nu am putut deschide poza. Fă alta.') })
  return raspuns(await cere(`./api/scan?tip=${tip}`, { method: 'POST', body: poza, headers: { 'Content-Type': 'image/jpeg' } }))
}
export const cautaCod = async (cod: string) => raspuns(await cere(`./api/produs?cod=${encodeURIComponent(cod)}`))
export const stare = async (): Promise<{ farfurieOnline: boolean }> => (await cere('./api/stare')).json()
