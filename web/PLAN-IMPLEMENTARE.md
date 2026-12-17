# Expozom web — plan de implementare (predare, 17.12.2026)

Pentru cine continuă lucrul (om sau agent) pe ramura `interfata-web`, cu acces la Figma. Citește întâi secțiunile 1–3, apoi ia sarcinile din 4 în ordine. Fiecare sarcină spune fișierele, cadrul din Figma și cum știi că e gata.

## 1. Unde suntem

- Aplicația e în `web/` (Next.js 16.4, React 19, Tailwind 3, MapLibre GL 6). Next 16 are schimbări față de ce știi: citește `node_modules/next/dist/docs/` înainte de cod nou (vezi `AGENTS.md`).
- Rulare: `cd web && npm install && npm run dev`. Verificare: `npx tsc --noEmit`, `npm test` (32 de teste), `npm run build`. Toate trei trec la predare.
- Trei taburi: `/` Locul meu, `/mananc` Ce mănânc, `/simt` Cum mă simt. Bara de jos: `src/components/ui/tab-bar.tsx`.
- Gata și verificat pe iPhone 14 emulat: fluxul „Cum mă simt” cu ecranul 112, scanarea care se deschide direct pe cameră, produsul Eugenia cap-coadă, harta OpenStreetMap aerisită cu stațiile ANAR, ecranul de salut al primei deschideri, fișa Stoenești după răspunsuri.
- Neverificat: nimic pe un telefon real (cameră, cod de bare citit, GPS, permisiune refuzată); pașii b–d ai primei deschideri au fost văzuți doar de agentul care i-a scris.
- Datele: `../demo/date.json`, `statii.geojson`, `goluri.geojson` sunt sursa unică, scrisă de echipă. `scripts/copy-maplibre.mjs` le copiază în `public/data/` la `dev`, `build` și `install`. Textele din ele se afișează cuvânt cu cuvânt.

## 2. Reguli care nu se negociază

Produs (din `../docs/INTERFATA.md` și `../docs/ML.md`):
- Un card, trei răspunsuri: ce e, de ce, ce fac. Nivelul e mereu cuvânt + formă + culoare (triunghi ridicat, romb moderat, cerc scăzut, pătrat gri hașurat necunoscut). „Necunoscut” nu e niciodată verde și nu înseamnă „fără risc”.
- Fără scor general, fără date inventate. Ce lipsește se spune („Nu avem date încă”). Nu promitem că DSP a fost anunțat: raportul de simptome rămâne în `localStorage`.
- Simptomele grave arată întâi 112. Text de minimum 16 px, ținte de minimum 48 px, contrast AA.

Design (deciziile lui Rareș din 17.12.2026, plus `/Users/frd21/Desktop/teralis/DESIGN_POLISH.md`):
- Albastru deschis medical, limbaj Apple (HIG, Liquid Glass), disciplina Teralis. Figma întâi, apoi cod.
- Fără badge-uri și pastile peste tot: capsula e doar pentru butonul principal (unul pe ecran), bara de jos cu butonul de scanare și controlul de straturi al hărții. Acțiunile secundare sunt text (`BTN_SECONDARY`) sau rânduri de listă grupată. Fără etichete de stare.
- Trei niveluri de suprafață fără borduri: fundal `bg-bg`, card `bg-panel rounded-card`, câmp `bg-raised`. Umbră și sticlă (`.glass`, `shadow-float`) doar pe ce plutește peste hartă sau cameră.
- O singură familie de litere, fără majuscule integrale, fără puncte mediane, fără „→” în butoane, fără gradiente sau glow. Cifre cu `tabular-nums` și virgulă zecimală.
- Mișcarea e mereu răspuns la o atingere; nimic în buclă în afara clipitului bufniței; totul se oprește la `prefers-reduced-motion`.
- Harta: OpenStreetMap real prin OpenFreeMap (stilul Liberty), aerisit de `src/lib/map/basemap.ts`. Un singur strat o dată. Fără hărți termice, fără marcaje care pulsează.

Mascota (bufnița, nume propus „Bufi”):
- Fișiere: `public/mascota/{privire,salut,nu-stiu,multumit,peek}.svg`; sursele în `design/mascota/v3/bufnita/`. Clipitul e în fișier.
- Componente: `src/components/ui/mascot.tsx` › `Mascot` (întreagă, `hopKey` pentru salt) și `MascotPeek` (peste marginea de sus a unui părinte `relative`; replica ei e primul rând din card).
- Apare la prima deschidere, în stări goale și ca peek acolo unde are un sfat. Niciodată lângă un verdict „ridicat” sau „moderat”, pe hartă, peste camera pornită sau în bara de jos.

## 3. Figma

Fișier „Expozom — aplicație și hartă”, cheie `LKRrBmzDFqzzIWOZLcpfvu`. Un nod `N:M` se deschide cu `?node-id=N-M`. Figma folosește Inter (SF Pro nu se încarcă acolo); în cod rămâne fontul de sistem cu Inter ca rezervă.

- Fundație `3:2`: variabile numite ca tokenii din `src/app/globals.css`, stiluri de text, componente (Buton `12:20`, Segment `12:29`, Card alegere `33:1575`, Selector loc `12:41`, Card verdict `19:157`, Foaie `19:165`, Bară de taburi `19:257`, Cale `34:173`, Rând bifă `30:136`).
- Aplicație `3:3`: 1 Locul meu `21:2`, 2 cu întrebări `22:220`, 3 De ce? `22:338`, 5 Scanare `24:1272`, 6 Produs `26:531`, 7 Fără date `26:671`, 8a–8c pași `27:637` `27:747` `27:806`, 8d 112 `27:859`, 8e Mulțumim `27:903`.
- Prima deschidere: 0a `31:774`, 0b1 `34:2060`, 0b2 `34:2141`, 0c1 `34:2232`, 0c2 `34:2280`, 0d1 `34:2506`, 0d2 `34:2578`, 0e1 `34:2648`, 0e2 `31:953`. Mișcare `34:2752`. Mascota în aplicație `34:2766`.
- Hartă `7:2`: Notă pentru implementare `37:1668`, 1 Apă `32:8`, 2 Aer `33:240`, 3 Industrie `33:1885`, 4 Stare goală `34:816`, 5a–5c foaia De ce? `34:2903` `34:2996` `34:3093`, 6 Locul meu hero `34:2416`, 7 Cockpit DSP `36:820`.
- Mascote: bufnița pe „Mascotă — sănătate 1” (rândul `37:1118`). Restul paginilor de mascote sunt variante respinse.

## 4. Sarcini, în ordine

### A. „Locul meu” după cadrele 1–3 (`src/components/loc/loc-screen.tsx`)
1. Mută „De ce?”, „Surse”, „Trimite” în cardul de verdict, sub butonul principal (ca `children` la `VerdictCard`).
2. Întrebările „Da / Nu” devin un control cu două segmente (o pistă `bg-raised rounded-control`, segmentul ales alb), ca în `12:29`.
3. Deasupra cardului, când există răspunsuri: rândul-rezumat din `src/lib/household.ts` plus „Schimbă” ca text. Azi nu e loc: controlul de straturi și creditele hărții stau lipite de card; coboară cardul sau urcă controlul.
4. `MascotPeek` peste cardul de întrebări (văzut de cine a sărit peste primul flux), cu primul rând „Două răspunsuri și fișa devine a ta.”
5. Foaia „De ce?” ca în `22:338`: o propoziție, harta mică, rânduri Sursa / Valoarea / Perioada / Certitudine.
6. Județul aliniat la dreapta în lista de locuri.
Gata când: capturile seamănă cu cadrele, nu există `rounded-full` în afara butonului principal, `npm test` trece.

### B. Prima deschidere (`src/components/onboarding/onboarding.tsx`)
1. Harta din pasul b e încărcată: `variant="embedded"` aduce straturi, zoom, legendă și grupuri într-o bandă de 200 px. Adaugă în `src/components/map/expo-map.tsx` o variantă simplă (fără comenzi, fără legendă, fără puncte, doar acul după alegere) și folosește-o aici.
2. Zborul hărții de la țară la loc (acum harta se reîncarcă). Aproximativ 900 ms, instant la mișcare redusă.
3. Confirmă pe ecran replica bufniței după alegerea locului („Am date de la o stație la 2,5 km.”); e acoperită doar de test (`stationLine` în `src/lib/places.ts`).
4. Gestul „înapoi” al telefonului să ducă la pasul anterior.
5. Căutarea din cadru nu e implementată: nu există geocoder. Fie rămâne afară, fie se leagă de Photon/Nominatim, cu acordul echipei.
Gata când: fiecare pas e capturat și seamănă cu perechile de cadre 0b–0e; fișa „Mișcare” e respectată.

### C. „Ce mănânc” după cadrele 6 și 7 (`src/components/scan/`, `src/app/mananc/food-screen.tsx`)
1. Produs: link „Scanează altul” cu săgeată sus-stânga; minusurile și plusurile în același card alb cu titlul verdictului; „Mai bune de pe același raft” ca listă grupată cu cuvântul nivelului la dreapta; sursa într-o propoziție.
2. Fără date: blocul hașurat direct pe pagină, cu linkul de întoarcere sus.
3. Exemplele („Eugenia, cu date”, „Petit beurre, fără date”) ca rânduri de listă cu săgeată, în foaia de istoric și pe ecranul de cameră nepornită.
4. Foaia de introducere manuală: `MascotPeek` cu „Codul are 8 sau 13 cifre, sub liniile negre.”
5. Lanterna din cadrul 5 e opțională: Safari pe iPhone nu o susține sigur.
Gata când: ambele produse de demo și starea de cameră nepornită sunt capturate și seamănă cu cadrele.

### D. Harta (`src/components/map/expo-map.tsx`, `src/lib/map/`)
1. Varianta `embedded`: panoul de zoom și legenda ca dreptunghiuri rotunjite (14 și 12 px), nu capsule, ca pe pagina „Hartă”.
2. Ecranul de hartă pe tot ecranul (cadrele 1–4), deschis din „Locul meu”, cu buton de întoarcere și fără bara de jos.
3. Stratul „Industrie” e gol: `public/data/industrie.geojson` nu există și consola arată un 404. Fie echipa aduce date cu coordonate, fie stratul se ascunde până atunci.
4. Regula de aer diferă: harta compară o citire de 5 minute cu ghidul OMS pe 24 h (15 și 37,5), fișele echipei folosesc regula anuală (5 și 15). Decizia e a echipei; scrie-o într-un singur loc (`src/lib/air.ts`).
5. Pagină sau foaie „Surse” cu licențele: ANAR CC BY 4.0, Sensor.Community ODbL, Open-Meteo CC BY 4.0, Open Food Facts ODbL, OpenStreetMap.

### E. Bufnița
1. Verifică pe un telefon real că clipitul se oprește cu „Reduce Motion”. Dacă nu, mută animația din SVG în CSS-ul paginii (SVG inline).
2. Retușuri de desen în `design/mascota/v3/bufnita/` (apoi copiază în `public/mascota/`): cusătura dintre pleoape la `multumit`, spațiul gol de deasupra urechilor la `peek`, corpul mai deschis, plasturele de pe piept să nu pară insignă.
3. Înclinarea capului cât așteaptă un răspuns cere SVG inline pe grupuri (`cap`, `ochi`); pivoții sunt în fișierele sursă.
4. Confirmă numele cu echipa.

### F. Cockpitul DSP (`36:820`)
Neînceput. Ecran de birou, 1440×900, în tema întunecată Teralis: listă de zone și goluri, hartă, panoul zonei. Stabilește întâi cu echipa dacă intră în demo.

### G. Curățenie
1. `public/fonts/` și `src/app/fonts.css` încă includ Outfit și JetBrains Mono; păstrează doar Inter.
2. `src/lib/levels.ts`: scoate câmpurile nefolosite (`soft`, `border`) dacă nimic nu le mai citește.
3. `design/mascota/`: păstrează `v3/bufnita/` și `fisa.html`; rundele respinse se pot șterge.
4. `PRODUCT.md` e scris din documentele lui Răzvan, fără interviu; revizuiește-l. Lipsește `DESIGN.md` (se poate genera cu skillul impeccable, `document`).
5. O trecere cu skillul `web-design-guidelines` pe toate ecranele.

### H. Test pe telefon
`npm run build && npm run start`, apoi `cloudflared tunnel --url http://localhost:3000` pentru un URL HTTPS (camera și GPS cer HTTPS). De verificat: cod de bare real citit pe iPhone (ZXing în WebAssembly, servit din `/zxing/`) și pe Android, mesajul la permisiune refuzată, „Unde sunt acum”, bara de jos cu zona sigură, clipitul bufniței. Un deploy pe Vercel e alternativa; cere acordul echipei înainte.

### I. Unde se leagă modelele
- `src/lib/food/models.ts`: `estimateNova` (M6) și `matchAlerts` (M2) întorc `null`; interfața nu arată nimic pentru ele până nu există un model servit.
- `src/app/api/eticheta/route.ts`: validează poza și răspunde 501. Aici intră citirea etichetei.
- M1 (nitrați): ieșirile vin prin `../demo/date.json` și `../demo/statii.geojson`. M4 (focare): raportul din `src/app/simt/page.tsx`, azi doar local; trimiterea cere backend și consimțământ GDPR (art. 9).

## 5. De hotărât cu echipa

- Există două interfețe: aceasta (`web/`, Next) și cea a lui Mario (`app/`, Vite, pe ramura `demo-si-modele`, cu regula „fără API live pe scenă”). Care merge pe scenă? Aici, datele live sunt doar aerul la „Unde sunt acum”, senzorii de pe hartă și produsele din afara fișierului echipei.
- Mascota animată se abate de la „mișcare doar la apariția verdictului” din `docs/INTERFATA.md`.
- Titlul produsului de demo e „Slab · ultraprocesat” în `date.json`, iar pentru produse live aplicația scrie „Slab, ultraprocesat”. Dacă trebuie identice, se schimbă fișierul echipei.
- Alternativele „mai bune” există doar pentru produsele din fișier: căutarea Open Food Facts v2 cere cont.

## 6. Antrenarea nodulilor (separat de `web/`)

- Sarcina lui Rareș din `docs/ANTRENARE.md` (ramura `demo-si-modele`): caracteristici DINOv2 și MedSigLIP pe NoduleMNIST3D, apoi regresie logistică. Se lucrează în `/Users/frd21/Desktop/healthon-antrenare/rulare-rares/`.
- La predare rularea nu se terminase: există `intermediar-dinov2-singur/`, dar nu și `de-trimis/`. De trimis lui Mario la final: `predictii_rares_*.csv` și `raport_rares.json`, ca fișiere.
- Reguli: etichetele de test nu se citesc, scorul final îl calculează Mario, tokenul Hugging Face nu se tipărește și nu ajunge în repo.

## 7. Cum verifici

- La fiecare pas: `npx tsc --noEmit`, `npm test`, apoi captură pe telefon emulat (Playwright, iPhone 14, cameră falsă cu `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`, geolocație București) și uită-te la imagine. Harta are nevoie de WebGL; în Chromium fără ecran merge cu SwiftShader.
- Logica nouă primește un test `node:test` lângă ea (`*.test.ts`, importuri relative cu extensia `.ts`).
- Nu pune clase Tailwind care se suprascriu între ele: scrie șirul întreg de clase pentru fiecare variantă.
- Nu edita `public/data/`, `public/maplibre/`, `public/zxing/`: sunt copiate de script și ignorate de git.
