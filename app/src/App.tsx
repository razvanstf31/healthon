import { useEffect, useState } from 'react'
import { incarca } from './date'
import type { Date_ } from './tipuri'
import { LocMeu } from './LocMeu'
import { Mancare } from './Mancare'
import { Harta } from './Harta'

type Tab = 'loc' | 'mancare' | 'harta'
const TABURI: { id: Tab; nume: string }[] = [
  { id: 'loc', nume: 'Locul meu' }, { id: 'mancare', nume: 'Ce mănânc' }, { id: 'harta', nume: 'Harta' },
]

export function App() {
  const [tab, setTab] = useState<Tab>('loc')
  const [d, setD] = useState<Date_ | null>(null)
  const [eroare, setEroare] = useState('')
  useEffect(() => { incarca().then(setD).catch(e => setEroare(String(e.message ?? e))) }, [])

  return (
    <div className="shell">
      <header className="antet">
        <span className="marca">Healthon</span>
        <span className="prototip">Prototip cu date precalculate</span>
      </header>
      <main className="continut" id="continut">
        {eroare && <p className="card">Nu am putut încărca datele ({eroare}).</p>}
        {!d && !eroare && <div className="schelet" aria-busy="true" aria-label="Se încarcă" />}
        {d && tab === 'loc' && <LocMeu locuri={d.locuri} />}
        {d && tab === 'mancare' && <Mancare produse={d.produse} />}
        {d && tab === 'harta' && <Harta statii={d.statii} goluri={d.goluri} />}
      </main>
      <nav className="taburi" aria-label="Secțiuni">
        {TABURI.map(t => (
          <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>{t.nume}</button>
        ))}
      </nav>
    </div>
  )
}
