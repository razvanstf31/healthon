import { useState } from 'react'
import type { Produs } from './tipuri'
import { felProdus } from './date'
import { Forma } from './Forma'

function FaraDate({ p }: { p: Produs }) {
  const [ales, setAles] = useState(false)
  return (
    <article className="card nivel-necunoscut">
      <p className="card-strat"><Forma nivel="necunoscut" size={28} /> {felProdus(p.cod)}</p>
      <h2 className="verdict">Nu-l avem încă.</h2>
      <p className="actiune">{p.mesaj}</p>
      <label className="btn-principal btn-eticheta">
        {p.buton}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => setAles(!!e.target.files?.length)} />
      </label>
      <p className="nota" role="status">
        {ales ? 'Poza e făcută, dar citirea etichetei nu e activă în prototip.' : 'În prototip, citirea etichetei nu e activă. Butonul doar deschide camera.'}
      </p>
    </article>
  )
}

function Lista({ semn, clasa, titlu, randuri }: { semn: string; clasa: string; titlu: string; randuri?: string[] }) {
  if (!randuri?.length) return null
  return (
    <ul className={`lista-semn ${clasa}`} aria-label={titlu}>
      {randuri.map(m => <li key={m}><span aria-hidden="true" className="semn">{semn}</span>{m}</li>)}
    </ul>
  )
}

function CuDate({ p }: { p: Produs }) {
  return (
    <article className="card nivel-ridicat">
      <p className="card-strat"><Forma nivel="ridicat" size={28} /> {felProdus(p.cod)}</p>
      <h2 className="verdict">{p.verdict.titlu}</h2>
      <p className="certitudine">Nutri-Score {p.nutriscore} · NOVA {p.nova}</p>
      <Lista semn="−" clasa="minus" titlu="Minusuri" randuri={p.minusuri} />
      <Lista semn="+" clasa="plus" titlu="Plusuri" randuri={p.plusuri} />
      <Lista semn="·" clasa="neutru" titlu="De știut" randuri={p.neutre} />
      {!!p.mai_bune?.length && (
        <>
          <h3 className="sub">Alternative mai bune</h3>
          <ul className="alt">
            {p.mai_bune.map(a => <li key={a.cod}><strong>{felProdus(a.cod)}</strong><span>Nutri-Score {a.nutriscore}</span></li>)}
          </ul>
        </>
      )}
      <p className="sursa">Sursa: {p.sursa}</p>
    </article>
  )
}

export function Mancare({ produse }: { produse: Produs[] }) {
  const [cod, setCod] = useState(produse[0].cod)
  const p = produse.find(x => x.cod === cod) ?? produse[0]
  return (
    <section aria-labelledby="t-man">
      <h1 id="t-man" className="sr-only">Ce mănânc</h1>
      <div className="segment" role="group" aria-label="Produsul">
        {produse.map(x => (
          <button key={x.cod} aria-pressed={x.cod === cod} onClick={() => setCod(x.cod)}>{felProdus(x.cod)}</button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {p.are_date ? <CuDate p={p} key={p.cod} /> : <FaraDate p={p} key={p.cod} />}
      </div>
    </section>
  )
}
