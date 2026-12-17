# Contractul de date pentru demo

**O singură sursă: folderul `demo/`.** Interfața din `app/` îl copiază la fiecare pornire și build (`app/copiaza-date.mjs`). Nu editați `app/public/date/`.

| Fișier | Ce conține |
|---|---|
| `demo/date.json` | 3 locuri și 2 produse, cu textele exact cum se afișează |
| `demo/statii.geojson` | 1.355 de stații ANAR: `nume`, `nitrati_mg_l`, `nivel`, `adancime_m` |
| `demo/goluri.geojson` | 157 de comune și orașe: `nume`, `judet`, `populatie`, `km_pana_la_statie` |
| `demo/fise.json` | **fișa pentru toate cele 3.181 de comune și orașe**, în formatul `Loc` din `app/src/tipuri.ts`, plus populație, apă, gaze și medic raportate la INS |
| `demo/luni_aer.json` | 42 de orașe: `oras` (fără diacritice), `pm25_2025`, `luni`. Text: „circa N luni, în medie, dacă îl respiri așa toată viața”. Certitudine: modelat |
| `demo/cauta.js` | `cauta(fise, "stoenesti olt")`: căutare fără diacritice, cel mult 8 rezultate |

`fise.json` nu e legat încă în aplicație: lipsește câmpul de căutare în `LocMeu.tsx`. Se generează cu `scripts/demo/fise.py`.

**În `fise.json`, aerul e pe 14 zile, nu anual:** ridicat dacă cel puțin 7 zile au trecut de 15 µg/m³, moderat de la o zi. `valoare` e gol, ca să nu apară lângă reperul anual. La apă, „scăzut” nu apare niciodată: 6,4% dintre stațiile cu vecini buni depășesc totuși limita.

## Reguli

- Niveluri: `scazut`, `moderat`, `ridicat`, `necunoscut`. Lipsa datelor e mereu `necunoscut`, niciodată `scazut`.
- Nitrați: până la 25 mg/l scăzut, 25–50 moderat, peste 50 ridicat (limita legală).
- Aer, PM2.5 anual: până la 5 µg/m³ scăzut (ghidul OMS), 5–15 moderat, peste 15 ridicat. Sunt pragurile noastre și aplicația spune asta.
- Banda de nitrați („test rapid”) poate da `ridicat` sau `necunoscut`, niciodată `scazut`.
- Mărcile nu apar pe ecran. Felul produsului e în `app/src/date.ts`, după codul de bare. La un produs nou, adăugați-l acolo.
- Fără emoji, fără diagnostic, fără „fără risc”.

## Pornire

```
cd app && npm install && npm run dev
```
