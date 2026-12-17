import type { Date_, Goluri, Statii } from './tipuri'

async function ia<T>(f: string): Promise<T> {
  const r = await fetch(`./date/${f}`)
  if (!r.ok) throw new Error(`${f}: ${r.status}`)
  return r.json() as Promise<T>
}

export async function incarca(): Promise<Date_> {
  const [d, statii, goluri] = await Promise.all([
    ia<Pick<Date_, 'locuri' | 'produse'>>('date.json'), ia<Statii>('statii.geojson'), ia<Goluri>('goluri.geojson'),
  ])
  return { locuri: d.locuri, produse: d.produse, statii, goluri }
}

// Pe ecran nu apar mărci, ci felul produsului. Cheia e codul de bare din demo/date.json.
const FEL: Record<string, string> = {
  '5941006101566': 'Biscuiți cu cremă',
  '5948539411612': 'Biscuiți cu vanilie',
  '7300400118101': 'Pâine crocantă simplă',
  '20006167': 'Pâine crocantă cu susan',
}
export const felProdus = (cod: string) => FEL[cod] ?? 'Produs fără nume'
