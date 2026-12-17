import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'

maplibregl.setWorkerUrl(workerUrl)
import type { Goluri, Statii } from './tipuri'
import { CUVANT } from './tipuri'
import { Forma, culoareNivel } from './Forma'

type Mod = 'statii' | 'goluri'
type Sel = { titlu: string; linii: string[]; sursa: string } | null

function iconGol(): ImageData {
  const s = 40, c = document.createElement('canvas'); c.width = c.height = s
  const g = c.getContext('2d')!
  g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2); g.clip()
  g.fillStyle = '#f4efe6'; g.fillRect(0, 0, s, s)
  g.strokeStyle = '#1f1914'; g.lineWidth = 2.5
  for (let i = -s; i < s * 2; i += 8) { g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke() }
  g.restore?.()
  const d = g.getImageData(0, 0, s, s)
  // contur
  const c2 = document.createElement('canvas'); c2.width = c2.height = s
  const g2 = c2.getContext('2d')!
  g2.putImageData(d, 0, 0)
  g2.beginPath(); g2.arc(s / 2, s / 2, s / 2 - 3, 0, Math.PI * 2); g2.strokeStyle = '#1f1914'; g2.lineWidth = 3.5; g2.stroke()
  return g2.getImageData(0, 0, s, s)
}

export function Harta({ statii, goluri }: { statii: Statii; goluri: Goluri }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [mod, setMod] = useState<Mod>('statii')
  const [sel, setSel] = useState<Sel>(null)
  const [gata, setGata] = useState(false)

  useEffect(() => {
    if (!el.current) return
    const m = new maplibregl.Map({
      container: el.current,
      style: { version: 8, sources: {}, layers: [{ id: 'fond', type: 'background', paint: { 'background-color': '#ece6d8' } }] },
      bounds: [[20.2, 43.6], [29.8, 48.3]],
      fitBoundsOptions: { padding: 12 },
      attributionControl: false,
      dragRotate: false,
      maxZoom: 11,
    })
    map.current = m
    m.touchZoomRotate.disableRotation()
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    m.on('load', () => {
      m.addImage('gol', iconGol(), { pixelRatio: 2 })
      m.addSource('judete', { type: 'geojson', data: './harta/judete.geojson' })
      m.addLayer({ id: 'j-fill', type: 'fill', source: 'judete', paint: { 'fill-color': '#f9f6ef' } })
      m.addLayer({ id: 'j-line', type: 'line', source: 'judete', paint: { 'line-color': '#9a9183', 'line-width': 1 } })
      m.addSource('statii', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: statii.statii.map(s => ({ type: 'Feature', properties: { ...s }, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } })) },
      })
      m.addLayer({
        id: 'statii', type: 'circle', source: 'statii',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3.5, 9, 8],
          'circle-color': ['match', ['get', 'nivel'], 'ridicat', culoareNivel('ridicat'), 'moderat', culoareNivel('moderat'), 'scazut', culoareNivel('scazut'), culoareNivel('necunoscut')],
          'circle-stroke-color': '#fff', 'circle-stroke-width': 1,
        },
      })
      m.addSource('goluri', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: goluri.localitati.map(l => ({ type: 'Feature', properties: { ...l }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } })) },
      })
      m.addLayer({
        id: 'goluri', type: 'symbol', source: 'goluri',
        layout: { 'icon-image': 'gol', 'icon-allow-overlap': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.85, 9, 1.4], visibility: 'none' },
      })
      const click = (layer: string) => (e: maplibregl.MapMouseEvent) => {
        const b: [maplibregl.PointLike, maplibregl.PointLike] = [[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]]
        const f = m.queryRenderedFeatures(b, { layers: [layer] })[0]
        if (!f) return
        const p = f.properties as Record<string, string | number>
        if (layer === 'statii') {
          setSel({
            titlu: `Stație de monitorizare: nivel ${CUVANT[p.nivel as keyof typeof CUVANT].toLowerCase()}`,
            linii: [`${Number(p.mg).toLocaleString('ro-RO')} mg/l nitrați`, ...(Number(p.adancime) ? [`Adâncime: ${Number(p.adancime).toLocaleString('ro-RO')} m`] : [])],
            sursa: statii.sursa.nume,
          })
        } else {
          setSel({
            titlu: `${p.nume}, ${p.judet}`,
            linii: ['Nicio stație cu date în apropiere: nu știm, deci nu spunem „fără risc”.', `Cea mai apropiată stație: ${Number(p.km).toLocaleString('ro-RO')} km`, `Populație: ${Number(p.populatie).toLocaleString('ro-RO')}`],
            sursa: `${statii.sursa.nume} (distanța până la cea mai apropiată stație)`,
          })
        }
      }
      m.on('click', 'statii', click('statii'))
      m.on('click', 'goluri', click('goluri'))
      setGata(true)
    })
    return () => { m.remove(); map.current = null }
  }, [statii, goluri])

  useEffect(() => {
    const m = map.current
    if (!m || !gata) return
    m.setLayoutProperty('statii', 'visibility', mod === 'statii' ? 'visible' : 'none')
    m.setLayoutProperty('goluri', 'visibility', mod === 'goluri' ? 'visible' : 'none')
    setSel(null)
  }, [mod, gata])

  return (
    <section aria-labelledby="t-harta">
      <h1 id="t-harta" className="sr-only">Harta</h1>
      <div className="segment" role="group" aria-label="Ce arată harta">
        <button aria-pressed={mod === 'statii'} onClick={() => setMod('statii')}>Stații</button>
        <button aria-pressed={mod === 'goluri'} onClick={() => setMod('goluri')}>Goluri</button>
      </div>
      <div className="harta-cutie">
        <div ref={el} className="harta" role="img" aria-label="Harta României cu județe și puncte de monitorizare. Atinge un punct pentru detalii." />
      </div>
      {mod === 'statii' ? (
        <ul className="legenda" aria-label="Legendă">
          {(['ridicat', 'moderat', 'scazut'] as const).map(n => (
            <li key={n}><span className="pct" style={{ background: culoareNivel(n) }} aria-hidden="true" />{CUVANT[n]}{n === 'ridicat' ? ' (peste 50 mg/l)' : n === 'scazut' ? ' (până la 25 mg/l)' : ' (25–50 mg/l)'}</li>
          ))}
        </ul>
      ) : (
        <ul className="legenda" aria-label="Legendă">
          <li><Forma nivel="necunoscut" size={18} />Gol de monitorizare: nu știm, nu „fără risc”</li>
        </ul>
      )}
      <p className="rezumat">
        {mod === 'statii'
          ? `${statii.total.toLocaleString('ro-RO')} stații, ${statii.peste50.toLocaleString('ro-RO')} peste 50 mg/l.`
          : `${goluri.total.toLocaleString('ro-RO')} localități fără stație aproape, ${goluri.populatie.toLocaleString('ro-RO')} locuitori.`}
      </p>
      <div aria-live="polite" className="selectie">
        {sel ? (
          <div className="card mic">
            <h2 className="verdict mic-t">{sel.titlu}</h2>
            {sel.linii.map(l => <p key={l}>{l}</p>)}
            <p className="sursa">Sursa: {sel.sursa}</p>
          </div>
        ) : <p className="nota">Atinge un punct de pe hartă.</p>}
      </div>
    </section>
  )
}
