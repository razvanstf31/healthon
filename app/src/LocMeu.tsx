import { useState } from 'react'
import type { Loc, Strat } from './tipuri'
import { CERT, CUVANT } from './tipuri'
import { Forma } from './Forma'

const REPER: Record<Strat['strat'], string> = {
  apa: 'Limita legală: 50 mg/l',
  aer: 'Ghidul OMS: 5 µg/m³. Pragurile noastre: până la 5 scăzut, 5–15 moderat, peste 15 ridicat.',
  radon: '',
}

/** Pe HTTP (demo prin Wi-Fi) telefonul nu oferă navigator.clipboard, deci copiem printr-un câmp temporar. */
async function copiaza(text: string) {
  if (navigator.clipboard) { await navigator.clipboard.writeText(text); return true }
  const t = document.createElement('textarea')
  t.value = text; t.readOnly = true; t.style.position = 'fixed'; t.style.opacity = '0'
  document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length)
  const ok = document.execCommand('copy'); t.remove()
  return ok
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

function Explicatie({ s, id, context }: { s: Strat; id: string; context?: string }) {
  return (
    <div className="explicatie" id={id}>
      <p>{s.explicatie}</p>
      {context && <p>{context}</p>}
      {s.valoare != null && (
        <p className="valoare">
          <span className="cifra">{s.valoare.toLocaleString('ro-RO')} {s.unitate}</span>
          <span className="reper">{REPER[s.strat]}</span>
        </p>
      )}
      {s.sursa && <p className="sursa">Sursa: {s.sursa}{s.perioada ? `, ${s.perioada}` : ''}</p>}
    </div>
  )
}

function Rand({ s }: { s: Strat }) {
  const [deschis, setDeschis] = useState(false)
  const id = `de-ce-${s.strat}`
  return (
    <li className="rand">
      <div className="rand-sus">
        <Forma nivel={s.nivel} />
        <div className="rand-text">
          <span className="rand-titlu">{s.eticheta}</span>
          <span className="rand-verdict">{CUVANT[s.nivel]}<span className="cert"> · {CERT[s.certitudine]}</span></span>
        </div>
        <button className="btn-text" aria-expanded={deschis} aria-controls={id} aria-label={`De ce? ${s.eticheta}`} onClick={() => setDeschis(!deschis)}>
          De ce?
        </button>
      </div>
      {deschis && <Explicatie s={s} id={id} />}
    </li>
  )
}

export function LocMeu({ locuri }: { locuri: Loc[] }) {
  const [id, setId] = useState(locuri[0].id)
  const [testez, setTestez] = useState(false)
  const [deCe, setDeCe] = useState(false)
  const [msg, setMsg] = useState('')
  const loc = locuri.find(l => l.id === id) ?? locuri[0]
  const v = loc.verdict
  const strat = loc.straturi.find(s => s.strat === v.strat) ?? loc.straturi[0]
  const apa = v.strat === 'apa'

  async function trimite() {
    const text = `${loc.nume}, ${loc.judet}. ${v.titlu}. ${v.actiune} ${v.detaliu} (${CERT[strat.certitudine]}${strat.sursa ? `; sursa: ${strat.sursa}` : ''}). Prototip cu date precalculate.`
    try {
      if (navigator.share) { await navigator.share({ title: `Expozom: ${loc.nume}`, text }); return }
      if (!(await copiaza(text))) throw new Error('copiere')
      setMsg('Copiat. Îl poți lipi într-un mesaj.')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setMsg('Nu am putut trimite. Selectează și copiază textul din card.')
    }
  }

  function schimba(x: string) { setId(x); setTestez(false); setDeCe(false); setMsg('') }

  return (
    <section aria-labelledby="t-loc">
      <h1 id="t-loc" className="sr-only">Locul meu</h1>
      <label className="camp" htmlFor="loc">Locul</label>
      <select id="loc" className="select" value={id} onChange={e => schimba(e.target.value)}>
        {locuri.map(l => <option key={l.id} value={l.id}>{l.nume === l.judet ? l.nume : `${l.nume}, ${l.judet}`}</option>)}
      </select>

      <div aria-live="polite" aria-atomic="true">
        <article className={`card nivel-${v.nivel}`} key={loc.id}>
          <p className="card-strat"><Forma nivel={v.nivel} size={28} /> {strat.eticheta} · {CERT[strat.certitudine]}</p>
          <h2 className="verdict">{v.titlu}</h2>
          <p className="actiune">{v.actiune} {v.detaliu}</p>
          {apa
            ? <button className="btn-principal" aria-expanded={testez} aria-controls="unde-testez" onClick={() => setTestez(!testez)}>{v.buton}</button>
            : <button className="btn-principal" aria-expanded={deCe} aria-controls="de-ce-top" onClick={() => setDeCe(!deCe)}>{v.buton}</button>}
          {apa && testez && <UndeTestez />}
          <div className="actiuni">
            {apa && <button className="btn-text" aria-expanded={deCe} aria-controls="de-ce-top" onClick={() => setDeCe(!deCe)}>De ce?</button>}
            <button className="btn-text" onClick={trimite}>Trimite</button>
          </div>
          {deCe && <Explicatie s={strat} id="de-ce-top" context={loc.de_ce} />}
          {msg && <p className="mesaj" role="status">{msg}</p>}
        </article>
      </div>

      <h2 className="sub">Toate straturile</h2>
      <ul className="randuri">
        {loc.straturi.map(s => <Rand key={loc.id + s.strat} s={s} />)}
      </ul>
    </section>
  )
}
