import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Forma } from '../Forma'
import type { Nivel } from '../tipuri'
import { cautaCod, scaneaza, stare, type Medicament, type ProdusScanat, type Raspuns, type Tip } from './api'
import './scan.css'

const CE: { tip: Tip; titlu: string; cum: string }[] = [
  { tip: 'produs', titlu: 'Produs din magazin', cum: 'Pozează codul de bare' },
  { tip: 'medicament', titlu: 'Medicament', cum: 'Pozează fața cutiei, cu numele' },
  { tip: 'farfurie', titlu: 'Farfuria ta', cum: 'Pozează mâncarea de sus' },
]
const DIN_NOU: Record<Tip, string> = { produs: 'Pozează din nou codul', medicament: 'Pozează din nou cutia', farfurie: 'Pozează din nou farfuria', eticheta: 'Pozează din nou eticheta' }

function Camera({ tip, clasa, peste, children }: { tip: Tip; clasa: string; peste: (tip: Tip, f: File) => void; children: ReactNode }) {
  return (
    <label className={clasa}>
      {children}
      <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) peste(tip, f) }} />
    </label>
  )
}

const Lista = ({ semn, clasa, titlu, r }: { semn: string; clasa: string; titlu: string; r?: string[] }) => r?.length
  ? <ul className={`lista-semn ${clasa}`} aria-label={titlu}>{r.map(x => <li key={x}><span aria-hidden="true" className="semn">{semn}</span>{x}</li>)}</ul> : null

function Card({ nivel, strat, titlu, children }: { nivel: Nivel; strat: string; titlu: string; children: ReactNode }) {
  return (
    <article className={`card nivel-${nivel}`}>
      <p className="card-strat"><Forma nivel={nivel} size={28} /> {strat}</p>
      <h2 className="verdict" tabIndex={-1}>{titlu}</h2>
      {children}
    </article>
  )
}

const NIVEL: Record<string, Nivel> = { slab: 'ridicat', mediu: 'moderat', bun: 'scazut' }
function CardProdus({ p, peste }: { p: ProdusScanat; peste: (tip: Tip, f: File) => void }) {
  const note = [p.nutriscore && `Nutri-Score ${p.nutriscore}`, p.nova && `NOVA ${p.nova}`].filter(Boolean).join(' · ')
  return (
    <Card nivel={p.are_date ? NIVEL[p.verdict.nivel] ?? 'necunoscut' : 'necunoscut'} strat={p.fel ?? 'Eticheta ta'} titlu={p.verdict.titlu}>
      {note && <p className="certitudine">{note}</p>}
      <Lista semn="−" clasa="minus" titlu="Minusuri" r={p.minusuri} />
      <Lista semn="+" clasa="plus" titlu="Plusuri" r={p.plusuri} />
      <Lista semn="·" clasa="neutru" titlu="De știut" r={p.neutre} />
      {p.mesaj && <p className="actiune">{p.mesaj}</p>}
      {!p.are_date && <Camera tip="eticheta" clasa="btn-principal btn-eticheta" peste={peste}>{p.buton}</Camera>}
      <p className="sursa">Sursa: {p.sursa}{p.cod && `, cod ${p.cod}`}</p>
    </Card>
  )
}

const luna = (d: string) => new Intl.DateTimeFormat('ro-RO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d))
const enumera = (s: string[]) => s.length < 2 ? s.join('') : `${s.slice(0, -1).join(', ')} și ${s.at(-1)}`
type RMed = Extract<Raspuns, { tip: 'medicament' }>

function CardMedicament({ r, vazute, alege }: { r: RMed; vazute: Medicament[]; alege: (m: Medicament) => void }) {
  const [ales, setAles] = useState<Medicament | null>(r.sigur || r.optiuni.length === 1 ? r.optiuni[0] : null)
  useEffect(() => { if (ales) alege(ales) }, [ales])
  if (!ales) return (
    <Card nivel="necunoscut" strat="Medicament" titlu="Care dintre ele e?">
      <p className="actiune">Numele nu se vede destul de clar. Alege ce scrie pe cutie.</p>
      <div className="scan-optiuni">{r.optiuni.map(m => <button key={m.nume} onClick={() => setAles(m)}><strong>{m.nume}</strong><span>{enumera(m.substante)}</span></button>)}</div>
    </Card>
  )
  const cu = enumera(ales.substante)
  const dublu = vazute.find(v => v.nume !== ales.nume && v.substante.some(s => ales.substante.includes(s)))
  const comuna = dublu?.substante.find(s => ales.substante.includes(s))
  return (
    <Card nivel={r.expirat ? 'ridicat' : dublu ? 'moderat' : 'necunoscut'} strat="Medicament" titlu={ales.nume ?? `Conține ${cu}`}>
      {ales.nume && cu && <p className="actiune">Substanța activă: <strong>{cu}</strong>.</p>}
      {!ales.nume && <p className="actiune">Nu am găsit cutia în lista din România, dar am citit substanța activă.</p>}
      <Lista semn="−" clasa="minus" titlu="Atenție" r={[
        ...(r.expirat && r.expira ? [`Expirat din ${luna(r.expira)}. Nu îl lua.`] : []),
        ...(dublu && comuna ? [`Ai scanat și ${dublu.nume ?? 'o altă cutie'}, care conține tot ${comuna}. Întreabă farmacistul înainte să le iei împreună.`] : []),
      ]} />
      <Lista semn="·" clasa="neutru" titlu="De știut" r={[
        ...(ales.reteta !== 'necunoscut' ? [`În România se eliberează ${ales.reteta === 'depinde de ambalaj' ? 'cu sau fără rețetă, în funcție de ambalaj' : ales.reteta}.`] : []),
        ...(r.expira && !r.expirat ? [`Expiră: ${luna(r.expira)}.`] : []),
        ...(!r.numeExact && ales.nume && r.optiuni.length > 1 ? ['Există și variante cu nume asemănător. Verifică pe cutie.'] : []),
      ]} />
      <p className="nota">Verifică numele cu cel de pe cutie. Nu e sfat medical: pentru doză, citește prospectul sau întreabă farmacistul.</p>
      <p className="sursa">Sursa: {r.sursa}</p>
    </Card>
  )
}

function CardFarfurie({ r }: { r: Extract<Raspuns, { tip: 'farfurie' }> }) {
  const [a, setA] = useState({ fel: r.fel!, sfat: r.sfat! })
  const toate = [{ fel: r.fel!, sfat: r.sfat! }, ...(r.variante ?? [])]
  return (
    <Card nivel="necunoscut" strat="Farfuria ta" titlu={r.sigur || a.fel !== r.fel ? a.fel : `Pare: ${a.fel.toLowerCase()}`}>
      <p className="actiune">{a.sfat}</p>
      {!!r.vede?.length && <Lista semn="·" clasa="neutru" titlu="Ce se vede" r={[`Se vede: ${enumera(r.vede)}.`]} />}
      {toate.length > 1 && (
        <div className="scan-variante" role="group" aria-label="Alege felul corect">
          <p className="nota">N-am nimerit? Alege tu:</p>
          {toate.map(v => <button key={v.fel} aria-pressed={v.fel === a.fel} onClick={() => setA(v)}>{v.fel}</button>)}
        </div>
      )}
      <p className="nota">Nu ghicim calorii din poză: ar fi prea nesigur.</p>
      <p className="sursa">{r.sursa}</p>
    </Card>
  )
}

const NU: Record<Tip, string> = {
  produs: 'Nu văd codul de bare. Apropie telefonul până se văd clar liniuțele sau scrie cifrele mai jos.',
  medicament: 'Nu am recunoscut medicamentul. Pozează fața cutiei, drept, cu numele mare în cadru.',
  farfurie: 'Nu pare o farfurie cu mâncare. Încearcă o poză de sus, cu lumină bună.',
  eticheta: 'Nu am găsit lista de ingrediente.',
}

export function Scaneaza() {
  const [tip, setTip] = useState<Tip | null>(null)
  const [rez, setRez] = useState<Raspuns | null>(null)
  const [eroare, setEroare] = useState('')
  const [poza, setPoza] = useState('')
  const [cod, setCod] = useState('')
  const [online, setOnline] = useState(false)
  const [vazute, setVazute] = useState<Medicament[]>([])
  const cerere = useRef(0), zona = useRef<HTMLDivElement>(null)
  useEffect(() => { stare().then(s => setOnline(s.farfurieOnline)).catch(() => {}) }, [])
  useEffect(() => () => { if (poza) URL.revokeObjectURL(poza) }, [poza])
  useEffect(() => { if (rez || eroare) { zona.current?.scrollIntoView({ block: 'start' }); zona.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }) } }, [rez, eroare])

  async function porneste(t: Tip, lucru: () => Promise<Raspuns>, f?: File) {
    const nr = ++cerere.current
    setTip(t); setRez(null); setEroare(''); setPoza(f ? URL.createObjectURL(f) : '')
    try { const r = await lucru(); if (nr === cerere.current) setRez(r) }
    catch (e) { if (nr === cerere.current) setEroare(e instanceof Error ? e.message : 'Ceva n-a mers. Încearcă din nou.') }
  }
  const peste = (t: Tip, f: File) => porneste(t, () => scaneaza(t, f), f)
  const gata = () => { cerere.current++; setTip(null); setRez(null); setEroare(''); setPoza('') }
  const inLucru = tip && !rez && !eroare

  return (
    <section aria-labelledby="t-scan" className="scan">
      <h1 id="t-scan" className={tip ? 'sr-only' : 'verdict'}>Ce vrei să afli?</h1>
      {!tip && (
        <>
          <div className="scan-ce">
            {CE.map(c => <Camera key={c.tip} tip={c.tip} clasa="scan-rand" peste={peste}><strong>{c.titlu}</strong><span>{c.cum}</span></Camera>)}
          </div>
          <form className="scan-cod" onSubmit={e => { e.preventDefault(); const c = cod.replace(/\s/g, ''); if (c) porneste('produs', () => cautaCod(c)) }}>
            <label className="camp" htmlFor="cod">Sau scrie cifrele de sub codul de bare</label>
            <div><input id="cod" className="select" inputMode="numeric" autoComplete="off" maxLength={18} value={cod} onChange={e => setCod(e.target.value)} /><button className="btn-principal">Caută</button></div>
          </form>
          <p className="nota">Nu păstrăm pozele. {online ? 'Poza cu farfuria e trimisă la un serviciu AI extern (Groq). Restul se citesc pe calculatorul nostru.' : 'Toate se citesc pe calculatorul nostru.'}</p>
        </>
      )}
      {tip && (
        <div ref={zona} className="scan-rezultat">
          {poza && <img src={poza} alt="Poza ta" className="scan-poza" />}
          <div aria-live="polite" aria-busy={!!inLucru}>
            {inLucru && <p className="mesaj scan-asteapta">Citesc{poza ? ' poza' : ' codul'}…</p>}
            {eroare && <Card nivel="necunoscut" strat="Scanare" titlu="N-a mers"><p className="actiune">{eroare}</p></Card>}
            {rez && !rez.gasit && <Card nivel="necunoscut" strat="Scanare" titlu="Mai încearcă o dată"><p className="actiune">{NU[rez.tip === 'produs' ? tip : rez.tip]}</p></Card>}
            {rez?.gasit && rez.tip === 'produs' && rez.produs && <CardProdus p={rez.produs} peste={peste} />}
            {rez?.gasit && rez.tip === 'medicament' && <CardMedicament r={rez} vazute={vazute} alege={m => setVazute(v => v.some(x => x.nume === m.nume) ? v : [...v, m])} />}
            {rez?.gasit && rez.tip === 'farfurie' && <CardFarfurie r={rez} />}
          </div>
          {!inLucru && (
            <div className="scan-jos">
              <Camera tip={rez?.tip === 'medicament' ? 'medicament' : tip} clasa="btn-text scan-iar" peste={peste}>{DIN_NOU[rez?.tip === 'medicament' ? 'medicament' : tip]}</Camera>
              <button className="btn-text" onClick={gata}>Scanează altceva</button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
