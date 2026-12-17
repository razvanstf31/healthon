import type { Date_ } from './tipuri'

async function j<T>(f: string): Promise<T> {
  const r = await fetch(`./date/${f}.json`)
  if (!r.ok) throw new Error(`${f}.json: ${r.status}`)
  return r.json() as Promise<T>
}

export async function incarca(): Promise<Date_> {
  const [locuri, statii, goluri, produse] = await Promise.all([
    j<Date_['locuri']>('locuri'), j<Date_['statii']>('statii'), j<Date_['goluri']>('goluri'), j<Date_['produse']>('produse'),
  ])
  return { locuri, statii, goluri, produse }
}
