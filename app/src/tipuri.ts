// Formatul din demo/date.json (vezi docs/CONTRACT-DEMO.md)
export type Nivel = 'ridicat' | 'moderat' | 'scazut' | 'necunoscut'
export type Certitudine = 'masurat' | 'estimat' | 'modelat' | 'necunoscut'
export interface Strat {
  strat: 'apa' | 'aer' | 'radon'
  eticheta: string
  nivel: Nivel
  certitudine: Certitudine
  explicatie: string
  valoare: number | null
  unitate: string | null
  perioada: string | null
  sursa: string | null
}
export interface Verdict { strat: Strat['strat']; nivel: Nivel; titlu: string; actiune: string; detaliu: string; buton: string }
export interface Loc { id: string; nume: string; judet: string; lat: number; lon: number; verdict: Verdict; straturi: Strat[]; de_ce: string }
export interface Alternativa { cod: string; nume: string; brand: string; nutriscore: string }
export interface Produs {
  cod: string; nume: string; brand: string; are_date: boolean
  verdict: { nivel: 'slab' | 'necunoscut' | string; titlu: string }
  minusuri?: string[]; plusuri?: string[]; neutre?: string[]
  nutriscore?: string; nova?: number; mai_bune?: Alternativa[]
  mesaj?: string; buton?: string; sursa: string
}
export type Puncte<P> = { type: 'FeatureCollection'; features: { type: 'Feature'; geometry: { type: 'Point'; coordinates: [number, number] }; properties: P }[] }
export type Statii = Puncte<{ nume: string; nitrati_mg_l: number; nivel: Nivel; adancime_m: number | null }>
export type Goluri = Puncte<{ nume: string; judet: string; populatie: number; km_pana_la_statie: number }>
export interface Date_ { locuri: Loc[]; produse: Produs[]; statii: Statii; goluri: Goluri }

export const CUVANT: Record<Nivel, string> = { ridicat: 'Ridicat', moderat: 'Moderat', scazut: 'Scăzut', necunoscut: 'Necunoscut' }
export const CERT: Record<Certitudine, string> = { masurat: 'măsurat', estimat: 'estimat', modelat: 'modelat', necunoscut: 'fără date' }
export const SURSA_APA = 'ANAR, 2020–2023'
