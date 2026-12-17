import { useState } from 'react'
import type { Produs } from './tipuri'
import { CUVANT } from './tipuri'
import { Forma } from './Forma'

function FaraDate({ p }: { p: Produs }) {
  const [ales, setAles] = useState(false)
  return (
    <article className="card nivel-necunoscut">
      <p className="card-strat"><Forma nivel="necunoscut" size={28} /> {p.nume}</p>
      <h2 className="verdict">Nu-l avem încă.</h2>
      <p className="actiune">Fotografiază lista de ingrediente.</p>
      <label className="btn-principal btn-eticheta">
        Fotografiază eticheta
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => setAles(!!e.target.files?.length)} />
      </label>
      <p className="nota" role="status">
        {ales ? 'Poza e făcută, dar citirea etichetei nu e activă în prototip.' : 'În prototip, citirea etichetei nu e activă. Butonul doar deschide camera.'}
      </p>
    </article>
  )
}

function CuDate({ p }: { p: Produs }) {
  const nivel = p.nivel ?? 'necunoscut'
  return (
    <article className={`card nivel-${nivel}`}>
      <p className="card-strat"><Forma nivel={nivel} size={28} /> {p.nume}</p>
      <h2 className="verdict">{p.verdict}</h2>
      <p className="certitudine">{CUVANT[nivel]}{p.nova ? ` · NOVA ${p.nova}` : ''}{p.aditivi != null ? ` · ${p.aditivi} aditivi` : ''}</p>
      {p.actiune && <p className="actiune">{p.actiune}</p>}
      {!!p.minusuri?.length && (
        <ul className="lista-semn minus" aria-label="Minusuri">
          {p.minusuri.map(m => <li key={m}><span aria-hidden="true" className="semn">−</span>{m}</li>)}
        </ul>
      )}
      {!!p.plusuri?.length && (
        <ul className="lista-semn plus" aria-label="Plusuri">
          {p.plusuri.map(m => <li key={m}><span aria-hidden="true" className="semn">+</span>{m}</li>)}
        </ul>
      )}
      {!!p.alternative?.length && (
        <>
          <h3 className="sub">Mai bune de pe același raft</h3>
          <ul className="alt">
            {p.alternative.map(a => <li key={a.nume}><strong>{a.nume}</strong>{a.motiv && <span>{a.motiv}</span>}</li>)}
          </ul>
        </>
      )}
      {p.sursa && <p className="sursa">Sursa: {p.sursa.url ? <a href={p.sursa.url} target="_blank" rel="noopener">{p.sursa.nume}</a> : p.sursa.nume}</p>}
    </article>
  )
}

export function Mancare({ produse }: { produse: Produs[] }) {
  const [id, setId] = useState(produse[0].id)
  const p = produse.find(x => x.id === id) ?? produse[0]
  return (
    <section aria-labelledby="t-man">
      <h1 id="t-man" className="sr-only">Ce mănânc</h1>
      <div className="segment" role="group" aria-label="Produsul">
        {produse.map(x => (
          <button key={x.id} aria-pressed={x.id === id} onClick={() => setId(x.id)}>{x.nume}</button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {p.areDate ? <CuDate p={p} key={p.id} /> : <FaraDate p={p} key={p.id} />}
      </div>
    </section>
  )
}
