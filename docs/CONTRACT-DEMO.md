# Contractul de date pentru demo

**O singură sursă: folderul `demo/`.** Interfața din `app/` îl copiază la fiecare pornire și build (`app/copiaza-date.mjs`). Nu editați `app/public/date/`.

| Fișier | Ce conține |
|---|---|
| `demo/date.json` | 3 locuri și 2 produse, cu textele exact cum se afișează |
| `demo/statii.geojson` | 1.355 de stații ANAR: `nume`, `nitrati_mg_l`, `nivel`, `adancime_m` |
| `demo/goluri.geojson` | 157 de comune și orașe: `nume`, `judet`, `populatie`, `km_pana_la_statie` |

## Reguli

- Niveluri: `scazut`, `moderat`, `ridicat`, `necunoscut`. Lipsa datelor e mereu `necunoscut`, niciodată `scazut`.
- Nitrați: până la 25 mg/l scăzut, 25–50 moderat, peste 50 ridicat (limita legală).
- Aer, PM2.5 anual: până la 5 µg/m³ scăzut (ghidul OMS), 5–15 moderat, peste 15 ridicat. Sunt pragurile noastre și aplicația spune asta.
- Mărcile nu apar pe ecran. Felul produsului e în `app/src/date.ts`, după codul de bare. La un produs nou, adăugați-l acolo.
- Fără emoji, fără diagnostic, fără „fără risc”.

## Pornire

```
cd app && npm install && npm run dev
```
