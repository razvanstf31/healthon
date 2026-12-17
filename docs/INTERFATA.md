# Planul de interfață

Baza: [teralis.ro](https://teralis.ro). Inspirația: Yuka, IQAir, ZOE, Oasis, First Street, iwaspoisoned. Propunere, netestată încă pe utilizatori.

## 1. Regula

**Un card, trei răspunsuri: ce e, de ce, ce fac.** Același card pentru apă, aer și mâncare. Dacă un element nu răspunde la una dintre cele trei întrebări, iese din ecran.

## 2. Ce luăm din Teralis

| Există în Teralis | Devine |
|---|---|
| Căutare „oraș, coordonate sau o întrebare” | „Caută satul, adresa sau întreabă ceva” |
| Fișa zonei, cu sursă pe rând | **Fișa de expunere** |
| „Necunoscut. Deci nu spunem «fără risc».” | Identic. E cel mai valoros lucru din Teralis. |
| Straturi pe hartă | Apă, aer, industrie; unul activ o dată |
| Asistent cu surse și pași vizibili | Asistentul de expunere |
| Raport PDF | Raport pentru medic sau cumpărător |
| POT, CUT, vârfuri, GeoJSON, scurtături | **Dispar** pentru cetățean |

Teralis e o unealtă densă, de birou, pentru profesioniști. Pentru Maria păstrăm identitatea și încrederea, nu densitatea. DSP-ul primește varianta densă.

**Stilul extras din CSS-ul public Teralis**

| Rol | Luminos (cetățean, implicit) | Întunecat (DSP) |
|---|---|---|
| Fundal | `rgb(230 221 204)` | `rgb(18 19 17)` |
| Panou | `rgb(244 239 230)` | `rgb(26 27 24)` |
| Text | `rgb(31 25 20)` | `rgb(237 237 236)` |
| Accent | `rgb(47 74 58)` verde închis | `rgb(212 168 75)` auriu |
| Bine | `rgb(45 106 69)` | `rgb(124 195 154)` |
| Atenție | `rgb(163 64 15)` | `rgb(240 138 75)` |
| Pericol | `rgb(162 59 42)` | `rgb(242 122 112)` |

Fonturi: Outfit la titluri, Inter la text, JetBrains Mono la cifre tehnice. Asocierea culorilor cu tema e dedusă din CSS.

**Corecție necesară:** în tema luminoasă, „atenție” și „pericol” sunt prea apropiate. Nivelul se arată mereu prin **cuvânt + formă + culoare**; „necunoscut” e gri hașurat, niciodată verde.

## 3. Ce luăm de la cei mai buni

| De la | Luăm | Nu luăm |
|---|---|---|
| **Yuka** | verdict instant, plusuri și minusuri, alternative, istoric colorat | [cont obligatoriu](https://screensdesign.com/showcase/yuka-food-cosmetic-scanner), bonus pentru „bio” |
| **IQAir** | cifră + cuvânt + poluant, comparația cu OMS, ora și sursa | butoane de cumpărare în sfaturile de sănătate |
| **ZOE** | [scală de risc în cuvinte](https://zoe.com/learn/new-study-testing-processed-food-risk-scale), poza ca intrare | dependența de abonament: [veniturile au scăzut aproape la jumătate](https://www.thegrocer.co.uk/news/zoe-gut-health-app-losses-swell-as-it-slashes-membership-price/718306.article) după ieftinire |
| **Oasis** | metoda de scor publicată | [scoruri ascunse după plată](https://apps.apple.com/us/app/6499478532), reclamate în recenzii; comisioane pe filtre |
| **First Street** | riscul apare unde se ia decizia (anunțul de casă) | jargon de risc |
| **iwaspoisoned** | raportare scurtă, fără cont | numirea publică a localurilor |

**Ce e al nostru:** gradul de certitudine pe fiecare valoare. În paginile citite, nu l-am văzut făcut explicit la niciunul.

## 4. Ecranele

**Prioritatea acum** (detalii în [PLAN.md](PLAN.md)): căutarea de localitate, rândul cu lunile la cele 42 de orașe, punctul „test rapid” pe hartă.

### Locul meu
```
┌──────────────────────────────┐
│ Satul demo, Olt          ⌄   │
│                              │
│ ▲ APA: RISC RIDICAT          │
│ Nu o folosi pentru bebeluș   │
│ până nu o testezi.           │
│ Fierberea nu scoate nitrații.│
│                              │
│ [ Unde o testez ]            │
│                              │
│ Apă    ▲ ridicat   estimat   │
│ Aer    ◆ moderat   modelat   │
│ Radon  ▨ necunoscut          │
│                              │
│ De ce?  ·  Surse  ·  Trimite │
├──────────────────────────────┤
│  Locul meu  Ce mănânc  Simt  │
└──────────────────────────────┘
```
Cel mai grav risc e primul. **Nu există scor general „62/100”:** o medie poate ascunde apa rea sub aerul bun. „De ce?” deschide fraza simplă, apoi harta, apoi datele.

### Ce mănânc
```
│ Biscuiți X                   │
│ ▲ SLAB · ultraprocesat       │
│ − zahăr mult                 │
│ − 3 aditivi                  │
│ + fibre                      │
│ Mai bune de pe același raft: │
│ ● Produs A      ● Produs B   │
```
**Cazul cel mai frecvent e „nu avem date”**: 75% din produsele românești din Open Food Facts. Deci nu e eroare, ci ecran principal: „Nu-l avem încă. Fotografiază lista de ingrediente și îl citim acum.” Alerta RASFF spune „produs similar” dacă lotul nu se potrivește exact.

### Cum mă simt
Trei atingeri: ce simți, de când, câți din casă. Simptomele grave arată întâi **112**. După trimitere: „Mulțumim. Un epidemiolog vede semnalul dacă apar mai multe în zonă.” Nu promitem că DSP-ul a fost anunțat dacă nu a fost.

### Cockpit DSP (desktop, întunecat)
Stânga: **lista „unde testăm săptămâna asta”**, cu motiv. Centru: harta Teralis. Dreapta: fișa și sursele. Lista e produsul, harta doar o explică. Până la datele din pilot, lista arată **zone la nivel național și goluri de monitorizare**, nu ordinea satelor dintr-un județ.

## 5. Prima deschidere

1. „Unde locuiești?” (căutare sau GPS)
2. **Rezultatul, imediat.** Fără cont.
3. Abia apoi două întrebări: „Ai fântână?”, „E un bebeluș, o gravidă sau un astmatic în casă?” Răspunsul schimbă pe loc sfatul.

Restul de patru întrebări din planul inițial apar când devin relevante. Camera se cere la prima scanare, notificările la prima alertă utilă.

## 6. Cuvinte

| Nu | Da |
|---|---|
| „NO₃ > 50 mg/l (P=0,71)” | „Risc ridicat de nitrați, estimat” |
| „Fără risc” | „Nu știm încă” / „Risc estimat scăzut” |
| „Pericol!” | „Nu folosi apa pentru bebeluș până nu o testezi” |
| „PM2.5: 21” | „De 4 ori peste ghidul OMS” |

## 7. Detaliile care îl fac „polished”

- Verdictul se citește de la un braț distanță; un singur buton principal.
- Mișcare doar la apariția verdictului, scurtă; respectă `prefers-reduced-motion`.
- Schelet de card la încărcare. Offline: ultima fișă, cu data ei.
- Text minimum 16 px, zone de atins 48 px, contrast AA, citire cu voce.
- Cardul distribuit pe WhatsApp e imagine + link: merge la cine nu are aplicația.
- Fără emoji ca pictograme, fără jumătăți de cerc colorate, fără insigne de seriozitate.

## 8. În ora de cod

**Da:** „Locul meu” cu 3 locuri, „Ce mănânc” cu 2 produse (unul fără date), harta stațiilor. **Nu:** cont, asistent live, cockpit, notificări.

**Testul înainte de scenă:** dați telefonul cuiva din afara echipei, 5 secunde. Dacă nu poate spune ce are de făcut, textul e greșit, nu omul.
