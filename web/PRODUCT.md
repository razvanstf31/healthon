# Product

Expozom: aerul, apa și mâncarea pe aceeași hartă, cu un singur lucru de făcut pentru fiecare om.
Sursa adevărului de produs: `../docs/INTERFATA.md`, `../docs/ML.md`, `../docs/PITCH.md`, `../EXPOZOM-FUZIUNE.md`.
Scris din aceste documente și din cererile proprietarului din 17.12.2026, fără interviu separat.

## Platform

web (mobile first; se testează în Safari pe iPhone și în Chrome pe Android)

## Stack

Next.js 16, React 19, Tailwind 3, MapLibre GL 6, Phosphor Icons. Fără backend propriu în demo.

## Users

Oameni fără pregătire tehnică: mama unui sugar dintr-un sat cu fântână, bunicul, astmaticul, nepotul de la oraș care are grijă de bunici. Țin telefonul într-o mână, la lumină de zi, acasă sau la raft în magazin.

## Product Purpose

Spune pentru locul omului și pentru produsul din mâna lui: ce e, de ce, ce fac. Cel mai grav risc e primul. Fără cont.

## Positioning

Ce au Yuka, IQAir și ZOE separat, pe o singură hartă, plus gradul de certitudine pe fiecare valoare (măsurat, estimat, modelat). Unde nu știm scrie „necunoscut”, niciodată „fără risc”.

## Operating Context

Hackathon, demo de 3 minute pe scenă cu telefoane reale. Aerul și produsele sunt date reale; apa și mediul au valori demonstrative, marcate.

## Capabilities and Constraints

- Trei secțiuni: Locul meu (harta și fișa de expunere), Ce mănânc (scanare de cod de bare), Cum mă simt (raport în 3 atingeri).
- Nu afișăm mg/l pentru un sat, nu punem diagnostice, nu promitem că DSP-ul a fost anunțat.
- Nu există scor general: o medie ascunde apa rea sub aerul bun.

## Brand Commitments

- Nivelul se arată mereu prin cuvânt + formă + culoare: triunghi ridicat, romb moderat, cerc scăzut, pătrat gri hașurat necunoscut.
- Un singur buton principal pe ecran. Fără emoji ca pictograme, fără jumătăți de cerc colorate, fără insigne.
- Direcția vizuală cerută de proprietar (17.12.2026): albastru deschis medical, Liquid Glass și ghidurile Apple; scanarea e butonul cel mai vizibil al aplicației.

## Evidence on Hand

Open-Meteo (aer), Open Food Facts (produse), OpenStreetMap (hartă). Rezultatele modelelor sunt în `../docs/ML.md`.

## Product Principles

1. Un card, trei răspunsuri. Ce nu răspunde la una dintre ele iese din ecran.
2. Verdictul se citește de la un braț distanță.
3. Onestitatea e parte din interfață: sursa, data și certitudinea stau lângă fiecare valoare.

## Accessibility & Inclusion

Text minimum 16 px, zone de atins 48 px, contrast AA, cititor de ecran, `prefers-reduced-motion` și `prefers-reduced-transparency` respectate. Limba: română.
