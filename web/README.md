# Expozom — aplicația web (mobile first)

Interfața din [`docs/INTERFATA.md`](../docs/INTERFATA.md): un card, trei răspunsuri (ce e, de ce, ce fac), trei taburi.
Stack-ul și harta vin din Teralis: Next.js 16, React 19, Tailwind 3, MapLibre GL 6.

| Rută | Ecran | Cod |
|---|---|---|
| `/` | Locul meu: fișa de expunere + harta | `src/app/page.tsx`, `src/components/loc/`, `src/components/map/` |
| `/mananc` | Ce mănânc: scanare de cod de bare | `src/app/mananc/`, `src/components/scan/`, `src/lib/food/` |
| `/simt` | Cum mă simt: raport în 3 atingeri | `src/app/simt/page.tsx` |

## Rulare

```
cd web
npm install
npm run dev          # http://localhost:3000
npm test             # testele logicii (node --test)
```

## Test de pe telefon

Camera merge doar pe HTTPS. Cel mai simplu, cu un tunel temporar:

```
npm run build && npm run start
cloudflared tunnel --url http://localhost:3000   # afișează un https://….trycloudflare.com
```

Fără cameră (introducere manuală a codului) merge și pe `http://<IP-ul laptopului>:3000`, în aceeași rețea.

## Ce e real și ce e demonstrativ

- **Precalculat de echipă, afișat cuvânt cu cuvânt:** fișele celor trei locuri și cele două produse de demo (`../demo/date.json`), stațiile ANAR și localitățile fără stație de pe hartă (`../demo/statii.geojson`, `../demo/goluri.geojson`). Scriptul `scripts/copy-maplibre.mjs` le copiază în `public/data/` la `dev` și `build`.
- **Live:** aerul pentru „Unde sunt acum” (Open-Meteo), senzorii de aer de pe hartă (Sensor.Community), produsele scanate care nu sunt în fișierul echipei (Open Food Facts), fundalul hărții (OpenStreetMap prin OpenFreeMap).
- **Lipsește:** stratul „Industrie” (nu există date cu coordonate) și citirea etichetei din poză (ruta răspunde 501).
- **Rămâne pe telefon:** raportul de simptome și istoricul de scanări (`localStorage`). Nimic nu pleacă spre un server.

## Unde se leagă modelele (docs/ML.md)

| Model | Punct de legare |
|---|---|
| M6, NOVA estimat din nutrienți | `src/lib/food/models.ts` › `estimateNova` |
| M2, potrivirea cu alerte RASFF/ANSVSA | `src/lib/food/models.ts` › `matchAlerts` |
| Citirea etichetei din poză (vision) | `src/app/api/eticheta/route.ts` |
| M1, nitrați | `../demo/date.json` (fișele locurilor, citite de `src/lib/places.ts`) și `../demo/statii.geojson` (stațiile de pe hartă) |
| M4, focare | raportul din `src/app/simt/page.tsx`, azi doar local |

Stilul (culori, forme, cuvinte) e în `src/app/globals.css`, `src/lib/levels.ts` și `src/components/ui/`.
Designul e în Figma („Expozom — aplicație și hartă”); ce a rămas de făcut e în [`PLAN-IMPLEMENTARE.md`](PLAN-IMPLEMENTARE.md).
