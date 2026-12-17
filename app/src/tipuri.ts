export type Nivel = 'ridicat' | 'moderat' | 'scazut' | 'necunoscut'
export type Certitudine = 'masurat' | 'estimat' | 'modelat' | 'fara_date'
export interface Sursa { nume: string; url: string }
export interface Strat {
  tip: 'apa' | 'aer' | 'radon' | string
  titlu: string
  nivel: Nivel
  certitudine: Certitudine
  verdict: string
  actiune: string
  deCe: string
  valoare: { numar: number; unitate: string; reper: string } | null
  sursa: Sursa
}
export interface Loc { id: string; nume: string; judet: string; lat: number; lon: number; populatie: number; straturi: Strat[] }
export interface Statie { lat: number; lon: number; mg: number; nivel: Nivel; adancime: number }
export interface Statii { sursa: Sursa; total: number; peste50: number; statii: Statie[] }
export interface Localitate { nume: string; judet: string; lat: number; lon: number; populatie: number; km: number }
export interface Goluri { total: number; populatie: number; nasteri: number; localitati: Localitate[] }
export interface Produs {
  id: string; nume: string; marcaAscunsa?: boolean; areDate: boolean
  nivel?: Nivel; verdict?: string; actiune?: string
  minusuri?: string[]; plusuri?: string[]; nova?: number; aditivi?: number
  alternative?: { nume: string; motiv: string }[]
  sursa?: Sursa
}
export interface Date_ { locuri: Loc[]; statii: Statii; goluri: Goluri; produse: Produs[] }

export const CUVANT: Record<Nivel, string> = { ridicat: 'Ridicat', moderat: 'Moderat', scazut: 'Scăzut', necunoscut: 'Necunoscut' }
export const CERT: Record<Certitudine, string> = { masurat: 'măsurat', estimat: 'estimat', modelat: 'modelat', fara_date: 'fără date' }
