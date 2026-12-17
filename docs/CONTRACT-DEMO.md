# Contractul de date pentru demo

Toate fișierele stau în `app/public/date/`, sunt precalculate și se încarcă local. Fără API live pe scenă.
Le scrie `scripts/demo/`, le citește `app/`. Cine schimbă un câmp îl schimbă și aici.

## Reguli

- `nivel`: `"ridicat" | "moderat" | "scazut" | "necunoscut"`. Lipsa datelor e mereu `necunoscut`, niciodată `scazut`.
- `certitudine`: `"masurat" | "estimat" | "modelat" | "fara_date"`.
- Textele sunt în română, cu diacritice, gata de afișat. Fără emoji, fără diagnostic, fără „fără risc”.
- Fiecare număr are `sursa`. Nimic inventat: ce nu iese din `datasets/` sau `docs/` nu apare.

## Praguri

| Strat | scazut | moderat | ridicat | necunoscut |
|---|---|---|---|---|
| Apă (fântână): mediana 2020–2023 la cea mai apropiată stație ANAR, la cel mult 10 km | ≤ 25 mg/l | 25–50 mg/l | > 50 mg/l | nicio stație cu date la ≤ 10 km sau apă din rețea fără date pe adresă |
| Aer: media PM2.5 pe 2025 | ≤ 5 µg/m³ (ghid OMS) | 5–25 µg/m³ | > 25 µg/m³ (limita UE actuală) | fără date |

## `locuri.json`

```json
[{
  "id": "bucuresti",
  "nume": "București",
  "judet": "București",
  "lat": 44.43, "lon": 26.10,
  "populatie": 0,
  "straturi": [{
    "tip": "apa | aer | radon",
    "titlu": "Apă din fântână",
    "nivel": "ridicat",
    "certitudine": "estimat",
    "verdict": "Risc ridicat de nitrați",
    "actiune": "Nu o folosi pentru bebeluș până nu o testezi. Fierberea nu scoate nitrații.",
    "deCe": "O propoziție simplă, cu cifra și distanța.",
    "valoare": { "numar": 0, "unitate": "mg/l", "reper": "limita legală: 50 mg/l" },
    "sursa": { "nume": "ANAR, 2020–2023", "url": "https://..." }
  }]
}]
```
`valoare` poate fi `null`. `straturi` e ordonat de la cel mai grav la cel mai puțin grav, cu `necunoscut` la final.
Trei locuri: `bucuresti`, `sat-demo` (zona Stoenești–Dăneasa, Olt) și `loc-fara-date` (o localitate reală dintre cele 157 de goluri).

## `statii.json`

```json
{ "sursa": { "nume": "ANAR, 2020–2023", "url": "https://..." },
  "total": 1355, "peste50": 0,
  "statii": [{ "lat": 0, "lon": 0, "mg": 0, "nivel": "ridicat", "adancime": 0 }] }
```

## `goluri.json`

```json
{ "total": 157, "populatie": 367848, "nasteri": 3013,
  "localitati": [{ "nume": "", "judet": "", "lat": 0, "lon": 0, "populatie": 0, "km": 0 }] }
```

## `produse.json`

```json
[{
  "id": "biscuiti-crema",
  "nume": "Biscuiți cu cremă",
  "marcaAscunsa": true,
  "areDate": true,
  "nivel": "ridicat",
  "verdict": "Ultraprocesat",
  "actiune": "Mai rar, nu zilnic.",
  "minusuri": ["zahăr mult: 38 g la 100 g"],
  "plusuri": [],
  "nova": 4, "aditivi": 3,
  "alternative": [{ "nume": "", "motiv": "" }],
  "sursa": { "nume": "Open Food Facts", "url": "https://world.openfoodfacts.org" }
}]
```
Două produse: unul cu date reale și unul cu `areDate: false`. Fără nume de brand pe ecran.
