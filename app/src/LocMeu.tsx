import { useState } from 'react'
import type { Loc, Strat } from './tipuri'
import { CERT, CUVANT } from './tipuri'
import { Forma } from './Forma'

function textTrimite(loc: Loc, s: Strat) {
  return `${loc.nume}: ${s.titlu}. ${s.verdict}. ${s.actiune} (${CERT[s.certitudine]}; sursa: ${s.sursa.nume}). Prototip cu date precalculate.`
}

function UndeTestez() {
  return (
    <div className="panou-pasi" id="unde-testez">
      <h3>Unde testezi apa</h3>
      <ol>
        <li>Mergi la laboratorul DSP județean sau la un laborator acreditat.</li>
        <li>Cere analiza de nitrați pentru apa din fântână.</li>
        <li>Până vine rezultatul, nu da apa bebelușilor. Fierberea nu scoate nitrații.</li>
      </ol>
    </div>
  )
}

function Rand({ s }: { s: Strat }) {
  const [deschis, setDeschis] = useState(false)
  const id = `de-ce-${s.tip}`
  return (
    <li className="rand">
      <div className="rand-sus">
        <Forma nivel={s.nivel} />
        <div className="rand-text">
          <span className="rand-titlu">{s.titlu}</span>
          <span className="rand-verdict">{CUVANT[s.nivel]}<span className="cert"> · {CERT[s.certitudine]}</span></span>
        </div>
        <button className="btn-text" aria-expanded={deschis} aria-controls={id} onClick={() => setDeschis(!deschis)}>
          De ce?
        </button>
      </div>
      {deschis && <Explicatie s={s} id={id} />}
    </li>
  )
}

function Explicatie({ s, id }: { s: Strat; id: string }) {
  return (
    <div className="explicatie" id={id}>
      <p>{s.deCe}</p>
      {s.valoare && (
        <p className="valoare">
          <span className="cifra">{s.valoare.numar.toLocaleString('ro-RO')} {s.valoare.unitate}</span>
          <span className="reper">{s.valoare.reper}</span>
        </p>
      )}
      <p className="sursa">Sursa: {s.sursa.url ? <a href={s.sursa.url} target="_blank" rel="noopener">{s.sursa.nume}</a> : s.sursa.nume}</p>
    </div>
  )
}

export function LocMeu({ locuri }: { locuri: Loc[] }) {
  const [id, setId] = useState(locuri[0].id)
  const [testez, setTestez] = useState(false)
  const [deCe, setDeCe] = useState(false)
  const [msg, setMsg] = useState('')
  const loc = locuri.find(l => l.id === id) ?? locuri[0]
  const top = loc.straturi[0]

  async function trimite() {
    const text = textTrimite(loc, top)
    try {
      if (navigator.share) { await navigator.share({ title: `Healthon: ${loc.nume}`, text }); return }
      await navigator.clipboard.writeText(text)
      setMsg('Copiat. Îl poți lipi într-un mesaj.')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setMsg('Nu am putut trimite. Selectează și copiază textul din card.')
    }
  }

  function schimba(v: string) { setId(v); setTestez(false); setDeCe(false); setMsg('') }

  return (
    <section aria-labelledby="t-loc">
      <h1 id="t-loc" className="sr-only">Locul meu</h1>
      <label className="camp" htmlFor="loc">Locul</label>
      <select id="loc" className="select" value={id} onChange={e => schimba(e.target.value)}>
        {locuri.map(l => <option key={l.id} value={l.id}>{l.nume}, {l.judet}</option>)}
      </select>

      <div aria-live="polite" aria-atomic="true">
        {top && (
          <article className={`card nivel-${top.nivel}`} key={loc.id}>
            <p className="card-strat"><Forma nivel={top.nivel} size={28} /> {top.titlu}</p>
            <h2 className="verdict">{top.verdict}</h2>
            <p className="certitudine">{CUVANT[top.nivel]} · {CERT[top.certitudine]}</p>
            <p className="actiune">{top.actiune}</p>
            {top.tip === 'apa' && (
              <button className="btn-principal" aria-expanded={testez} aria-controls="unde-testez" onClick={() => setTestez(!testez)}>
                Unde o testez
              </button>
            )}
            {testez && top.tip === 'apa' && <UndeTestez />}
            <div className="actiuni">
              <button className="btn-text" aria-expanded={deCe} aria-controls="de-ce-top" onClick={() => setDeCe(!deCe)}>De ce?</button>
              <button className="btn-text" onClick={trimite}>Trimite</button>
            </div>
            {deCe && <Explicatie s={top} id="de-ce-top" />}
            {msg && <p className="mesaj" role="status">{msg}</p>}
          </article>
        )}
      </div>

      <h2 className="sub">Toate straturile</h2>
      <ul className="randuri">
        {loc.straturi.map(s => <Rand key={loc.id + s.tip} s={s} />)}
      </ul>
    </section>
  )
}
