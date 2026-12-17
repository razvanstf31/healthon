# Șlefuirea redesign-ului: unde am rămas

Scris la 17 decembrie 2026, după testul lui Rareș pe telefon. Completează `PLAN-IMPLEMENTARE.md` (regulile din
secțiunea 2 și cadrele Figma din secțiunea 3 rămân valabile). Ramura: `interfata-web`, ultimul commit urcat `10bab85`.

## 1. Ce a spus Rareș după test

- „E prea slop peste tot.” Ecranele funcționează, dar par generate, nu proiectate.
- Harta: butonul de micșorat **nu e ce a cerut**. Vrea ca panoul de sub hartă (cel cu verdictul și restul) să poată
  fi **tras cu degetul în sus și în jos**, ca să vadă mai multă hartă sau mai mult conținut. Referința e Teralis.
- Prima deschidere: tranzițiile și animațiile sunt brute; bufnița mică de deasupra liniei de pași „să fie altcumva,
  poate să fie pe ecran”; întrebarea „Ai fântână?” trebuie reformulată.
- Reperul de gust e Teralis: `/Users/frd21/Desktop/teralis/DESIGN_POLISH.md` și componentele din
  `/Users/frd21/Desktop/teralis/frontend/src/components/`.

## 2. Ce e făcut și urcat

- Toate ecranele din plan, secțiunile A, B, C, D1–D3, D5, E1, G1–G2: „Locul meu”, prima deschidere în patru pași,
  „Ce mănânc” (scanner, produs, fără date, introducerea codului, istoric), „Cum mă simt”, foile „De ce?” și „Surse”.
- O trecere de ușurință în folosire: nimic sub bara de jos, focus pe verdict după alegerea locului, validarea
  codului cu o propoziție, răspunsul atins se confirmă, creditele hărții se strâng după 5 secunde.
- Bufnița în `public/mascota/`, cu copii nemișcate pentru „Reduce Motion” (`scripts/mascota-static.mjs`).
- Verificat la ultimul commit: `npx tsc --noEmit` curat, `npm test` 34 din 34, `npm run build` reușit.
- Nimic nu a fost verificat pe un telefon real de către agenți: camera, GPS-ul și tastatura le-a văzut doar Rareș.

## 3. Ce e început și neterminat

Agentul de șlefuire a primei deschideri a fost oprit la început. A lăsat un singur fișier nou, **nefolosit încă**:

- `src/components/onboarding/owl.tsx`: bufnița desenată inline din grupurile sursei, cu patru poze (`salut`,
  `asculta`, `multumit`, `nu-stiu`) ca seturi de unghiuri peste aceeași geometrie, deci trecerea între poze e o
  tranziție CSS. Are și `hop`, `nod`, `wave`. **Nu a fost randat și nici privit de nimeni**; unghiurile sunt luate
  din fișierele de poză, dar pot fi greșite. Cine continuă îl verifică întâi sau îl rescrie.
- `src/components/onboarding/onboarding.tsx` e neschimbat: bufnița mică de 80 px stă tot deasupra liniei, textul e
  tot „Ai fântână?”, tranzițiile sunt cele vechi.
- `owl.tsx` nu e în git (fișier nou, necomis).

## 4. Ce rămâne de făcut, în ordine

### 4.1 Prima deschidere (`src/components/onboarding/`)

1. Bufnița devine un personaj mare, pe ecran, montat o singură dată pe tot fluxul: circa 160–190 px la salut, apoi
   circa 112–128 px, în aceeași poziție la pașii 2–4. Întrebarea e replica ei, fără balon de bandă desenată.
   Reacționează la răspuns (salt sau înclinarea capului) și își schimbă poza fără „pop”.
2. Tranzițiile între pași, ca un singur sistem: cu direcție (înainte iese spre stânga, înapoi în oglindă),
   240–320 ms, ease-out, răspunsurile intră eșalonat la circa 40 ms. Răspunsul ales se confirmă întâi (umplere și
   bifă, 160–200 ms), apoi pleacă pasul. Fără salt de layout: bufnița și linia nu se mișcă din loc.
3. Linia de pași rămâne, subțire, sus: umplere animată, inel pe pasul curent, bifă pe cei făcuți.
4. Sfârșitul fluxului e o predare lină spre fișă, nu o tăietură.
5. Texte: „Ai fântână?” devine o întrebare firească, de felul „De unde bei apă acasă?”, cu „Din fântână” și „De la
   rețea” (valoarea salvată rămâne același boolean). Aceeași formulare și pe cardul de întrebări din
   `src/components/loc/loc-screen.tsx`. Rezumatul din `src/lib/household.ts` se schimbă doar dacă trebuie.

### 4.2 Panoul care se trage peste hartă (`src/components/loc/loc-screen.tsx`, `src/components/map/expo-map.tsx`)

1. Scoate butonul „Micșorează harta / Mărește harta” și cele două înălțimi fixe (300 px și 168 px).
2. Harta umple ecranul în spate; conținutul stă într-un panou cu mâner, care se trage cu degetul între trei
   opriri: jos (se vede harta, din panou rămân rezumatul și titlul verdictului), mijloc (ca acum), sus (conținutul
   pe tot ecranul, cu derulare în interior). Se oprește singur pe cea mai apropiată oprire.
3. Mânerul e și buton: atingerea lui trece la următoarea oprire, are nume accesibil și merge de la tastatură.
   Derularea din panou nu trebuie să se bată cu tragerea (se trage de mâner și de antet; conținutul derulează
   doar când panoul e sus).
4. Bara de jos rămâne deasupra; harta primește `resize()` și ține locul ales centrat în partea rămasă vizibilă.
5. Referințe din Teralis, de citit înainte: `components/map/map-dock.tsx`, `components/workspace/resizer.tsx` și
   felul în care `components/map-explorer.tsx` arată panoul pe telefon (`mobileSheet`). Nu le-am citit în detaliu:
   verifică ce fac înainte să le urmezi.

### 4.3 „Slop peste tot”: o trecere de finisaj pe restul ecranelor

Rareș nu a numit ecranele, deci prima treabă e o critică pe capturi, nu cod: fiecare ecran față de regulile din
`DESIGN_POLISH.md` și față de cadrul lui din Figma, cu lista diferențelor ordonată după cât se văd. Apoi se repară
cele mai vizibile: ritmul spațiilor, ierarhia textului, stările de apăsare, aliniamentele, tot ce pare pus la
întâmplare. Fără redesign și fără elemente noi.

### 4.4 Rămase din plan

F (ecranul DSP), E2–E4 (retușuri la desenul bufniței, numele ei), G3–G5, H (test pe telefon), deciziile de echipă
din secțiunea 5 a planului. La hartă: mesaj când pică internetul după încărcare; creditele stau sub marginea
panoului în primele 5 secunde.

## 5. Cum se lucrează și se verifică

- `cd web && npm install && npm run dev -- -p 3111`. Next 16: citește `web/AGENTS.md` întâi.
- Figma, doar citire: fișierul `LKRrBmzDFqzzIWOZLcpfvu`; id-urile cadrelor sunt în plan, secțiunea 3.
- Capturi cu Playwright-ul din Teralis (`/Users/frd21/Desktop/teralis/frontend/node_modules/playwright/index.mjs`,
  `devices["iPhone 14"]`, cu `executablePath` spre
  `~/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`).
  Animațiile se judecă pe **secvențe de cadre** (o captură la 60 ms, timp de 600 ms după o atingere), nu pe una.
- La final: `npx tsc --noEmit`, `npm test`, `npm run build`, toate curate.
- Reguli care nu se negociază: fără badge-uri și pastile, un singur buton principal pe ecran, o singură familie de
  litere, fără gradiente și fără strălucire, mișcare doar ca răspuns la o acțiune (clipitul bufniței e singura
  excepție), totul se oprește la „Reduce Motion”, bufnița niciodată lângă un verdict „ridicat”, pe hartă sau peste
  camera pornită, nicio dată inventată.

## 6. Promptul de continuare

Promptul e gândit pentru un agent pe ecran (4.1, 4.2, 4.3), porniți pe rând sau în paralel; fiecare primește
același text, cu rândul „SARCINA TA” schimbat.

```
Lucrezi la Expozom, o aplicație web de sănătate publică în română, mobile first, în
/Users/frd21/Desktop/healthon/web (Next.js 16.4, React 19, Tailwind 3, MapLibre GL 6; ramura interfata-web).
Aplicația merge, dar proprietarul a testat-o pe telefon și a spus că arată „slop”: pare generată, nu proiectată.
Treaba ta e șlefuirea, nu funcții noi.

CITEȘTE ÎNTÂI, în ordinea asta:
1. web/STARE-REDESIGN.md (unde am rămas și ce a cerut proprietarul, cu vorbele lui)
2. web/PLAN-IMPLEMENTARE.md, secțiunile 2 (reguli) și 3 (cadrele Figma)
3. web/AGENTS.md (Next 16 diferă de ce știi; citește pagina potrivită din node_modules/next/dist/docs/
   înainte să scrii cod Next nou)
4. /Users/frd21/Desktop/teralis/DESIGN_POLISH.md: e gustul proprietarului și reperul de calitate. Urmează-l.

SARCINA TA: secțiunea 4.1 din STARE-REDESIGN.md (prima deschidere: bufnița pe ecran, tranzițiile, textele).
[pentru al doilea agent: secțiunea 4.2, panoul care se trage peste hartă]
[pentru al treilea agent: secțiunea 4.3, critica pe capturi și finisajul celorlalte ecrane]

CUM LUCREZI:
- Uită-te întâi la ce există: pornește aplicația (npm run dev -- -p 3111, dacă nu rulează deja), fă capturi ale
  ecranului tău pe un iPhone 14 emulat și deschide cadrul lui din Figma (fișierul LKRrBmzDFqzzIWOZLcpfvu, doar
  citire). Scrie în trei rânduri ce anume îl face să pară generat, apoi repară exact acele lucruri.
- Pentru 4.1: src/components/onboarding/owl.tsx e un început nefolosit și neverificat. Randează-l și privește-l
  înainte să te bazezi pe el; dacă e greșit, rescrie-l.
- Pentru 4.2: citește întâi cum face Teralis panoul de pe telefon (components/map/map-dock.tsx,
  components/workspace/resizer.tsx, mobileSheet din components/map-explorer.tsx) și scoate butonul de micșorat.
- Fără dependențe noi. CSS simplu pentru mișcare; gesturile cu Pointer Events.
- Regulile din plan rămân: fără badge-uri și pastile, un singur buton principal pe ecran, o familie de litere,
  fără gradiente, mișcare doar ca răspuns la o acțiune, totul oprit la „Reduce Motion”, ținte de minimum 48 px,
  text de minimum 16 px, bufnița niciodată lângă un verdict „ridicat”, nicio dată inventată, textele echipei
  rămân cuvânt cu cuvânt.
- Atinge doar fișierele ecranului tău. Dacă ai nevoie de o schimbare în src/components/ui/, globals.css sau
  tailwind.config.js, adaugă, nu schimba nume existente.

VERIFICĂ PRIVIND, nu presupunând:
- Animațiile și tragerea se judecă pe secvențe de cadre (o captură la 60 ms, 600 ms după fiecare atingere),
  deschise și privite: sare ceva, se suprapune, clipește, stă strâmb la jumătatea drumului?
- Fiecare stare la 390 px și la 320 px lățime, o dată cu reducedMotion: "reduce", consola fără erori.
- La final: npx tsc --noEmit, npm test și npm run build, toate curate. Un test node:test lângă orice logică
  nouă care nu e banală (de exemplu alegerea opririi celei mai apropiate a panoului).

RAPORTEAZĂ scurt și cinstit: ce părea generat și ce ai schimbat, ce ai văzut în cadre, ce a rămas neterminat.
Nu afirma nimic ce nu ai văzut. Nu face commit și nu urca nimic fără să ți se ceară.
```
