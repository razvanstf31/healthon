# Expozom.ro: pitch

**Cererea și demo-ul s-au schimbat: citiți întâi [PLAN.md](PLAN.md).**

Regula documentului: fiecare cifră are sursă sau script. Ce e propunere scrie „propunere”. Nu adăugați cifre din memorie pe scenă.

## 1. Mesajul

**Într-o frază:** Aerul, apa și mâncarea ne afectează împreună, dar statul le măsoară separat. Expozom le pune pe aceeași hartă și îi spune omului un singur lucru: ce să facă azi.

**Pentru juriu:** Nu înlocuim laboratorul. Îi spunem unde să meargă mai întâi.

**De ținut minte:** „Codul poștal spune despre sănătatea ta mai mult decât crezi. Noi îl facem citibil.”

## 2. Cele cinci cifre

| Cifra | Cum o spunem | Sursa | Ce NU spunem |
|---|---|---|---|
| **17 vs. sub 2** | „Mediul și stilul de viață explică în plus 17 puncte procentuale din variația mortalității. Riscul genetic pentru 22 de boli, sub 2.” | [Argentieri et al., Nature Medicine 2025](https://pubmed.ncbi.nlm.nih.gov/39972219/), 492.567 de participanți UK Biobank | „Mediul cauzează 17% din decese”. E asociere și include stilul de viață. |
| **1 din 12** | „În 2025, 12.323 de copii, 1 din 12 nou-născuți, s-au născut în localități fără apă distribuită raportată la INS.” | INS POP201D + GOS108A; 527 de localități, 1,5 mil. oameni cu domiciliul acolo | „12.323 de copii beau apă cu nitrați”. Lipsa din INS poate fi și neraportare. |
| **1 din 10** | „La 10,6% dintre stațiile de apă subterană, nitrații depășesc 50 mg/l.” | ANAR 2020–2023, 1.355 de stații, mediana anilor | „10% din fântâni”. Stațiile sunt foraje de monitorizare, nu fântâni. |
| **42 din 42** | „În 2025, toate cele 42 de orașe analizate au depășit ghidul OMS de 5 µg/m³ PM2.5. 41 au fost peste 10, limita UE pentru 2030.” | Open-Meteo/CAMS, medii anuale 2025 | „Am măsurat”. Sunt valori modelate. |
| **57.198** | „Atâtea cazuri de boală diareică acută s-au diagnosticat în sezonul iunie–octombrie 2026, cu 5,5% mai multe decât în 2025.” | Raportul CNSCBT, sezonul 2026 | „Toate vin din apă sau mâncare.” |

**Piesa centrală: harta a ceea ce nu știm**

> „Cel mai periculos loc de pe hartă nu e cel roșu. E cel gol.”

- **157 de comune și orașe, 367.848 de oameni, 3.013 nașteri în 2025:** fără apă distribuită raportată la INS **și** fără nicio stație ANAR cu date la mai puțin de 10 km.
- **Expunere cumulată:** 460 de localități (1,29 mil. de oameni) fără apă și fără gaze raportate, deci probabil cu fântână și sobe. În 95 dintre ele (175.761 de oameni) nu apare nici medic de familie.
- **Spunem mereu „la 10 kilometri”.** Cifra ține de prag: la 15 km sunt 58, la 20 km sunt 17.
- Populația e după domiciliu, distanța e din punctul localității, iar lipsa din INS poate fi neraportare.

**De rezervă**
- **Lunile:** „Aerul din București costă, în medie, circa 19 luni de viață, dacă îl respiri așa toată viața.” Slatina 13, Tulcea 5. Calcul propriu cu metoda AQLI, pe aer modelat din 2025; `scripts/baselines/luni_aer.py`. Nu spuneți „tu pierzi 19 luni”.
- **Aer măsurat, nu modelat:** în 2025, toate cele 37 de stații oficiale cu cel puțin 75% din zile au depășit ghidul OMS de 5 µg/m³ PM2.5, iar 33 au trecut de 10, limita UE pentru 2030. Sursa: EEA, date verificate; `scripts/baselines/aer_masurat.py`. E mai puternică decât „42 din 42”, care e modelată.
- Controlul Inspecției Sanitare în rural, mai 2026: din 829 de probe de apă, 15% neconforme microbiologic și 13% chimic; 1.008 din 3.040 de obiective fără autorizație sanitară. Sursa: raportul MS din `datasets/apa/`.
- RASFF: 33.972 de notificări în setul nostru, 17.670 marcate „serious”.
- București 2025: PM2.5 mediu 21 µg/m³, de peste 4 ori ghidul OMS (modelat).

## 3. Povestea: două uși

**Maria, 29 de ani, într-un sat din Olt.** Are un bebeluș și o fântână. Apa e limpede, fără gust ciudat. Nitrații nu se văd, nu se miros, iar fierberea nu îi scoate. Într-un [studiu pe 71 de copii din Transilvania](https://pmc.ncbi.nlm.nih.gov/articles/PMC1240955), methemoglobinemia s-a asociat cel mai puternic cu nitrații din lapte praf și ceai făcute cu apă contaminată.

**Andrei, fratele ei, în București.** Are astm. Știe temperatura de mâine, dar nu știe dacă mâine e o zi bună de alergat.

Aceeași familie, două expuneri, niciun loc comun unde să le vadă. *(Personaje ilustrative: spuneți asta dacă sunteți întrebați.)*

## 4. Discursul de 3 minute

**0:00 · Cârligul.**
„Maria face lapte praf cu apă din fântână. A fiert-o, deci crede că e sigură. Nu e neapărat așa: fierberea omoară bacteriile, dar nu scoate nitrații. Nimeni nu i-a spus.”

**0:20 · Dimensiunea.**
„Anul trecut, unul din doisprezece nou-născuți din România a venit pe lume într-o localitate fără apă distribuită raportată la INS. La una din zece stații de apă subterană, nitrații trec de limită. Și în toate cele 42 de orașe analizate, aerul depășește ghidul OMS. Cel din București costă, în medie, circa 19 luni de viață, dacă îl respiri așa toată viața.”

**0:45 · De ce nu se vede.**
„Datele există. Sunt la Apele Române, la INS, la Comisia Europeană, în PDF-uri și tabele care nu vorbesc între ele. Le-am adunat.”

**1:00 · Soluția, cu ecranul în față.**
*(Cereți unui jurat o localitate și deschideți-i fișa.)*
„Asta știm despre localitatea dumneavoastră, și asta nu știm. La fel își caută și Maria satul. Nu vede un tabel. Vede o frază: «Apa: risc ridicat, estimat. Nu o folosi pentru bebeluș până nu o testezi.» Dedesubt, unde o testează. Același card și pentru aer, și pentru mâncare: ce e, de ce, ce faci.”

**1:35 · Inteligența.**
„Nu putem testa fiecare fântână. Am antrenat un prim model pe 1.355 de stații din țară și l-am verificat pe zone pe care nu le văzuse. Din 135 de probe alese la întâmplare, găsești cam 14 depășiri. Cu lista noastră, cam 40. Dar cel mai periculos loc de pe hartă nu e cel roșu. E cel gol: 157 de comune și orașe fără apă raportată și fără nicio stație la 10 kilometri.”

**2:05 · Încrederea și cercetarea.**
„Unde nu știm, scriem «necunoscut», niciodată «fără risc». Cercetarea merge mai departe, alături de un doctorand în ML medical. Primul nostru experiment, pe 310 noduli pulmonari de test, separă suspiciunea mare de cea mică cu AUC 0,90; o regresie simplă ajunge la 0,86. E cercetare, nu diagnostic. Expozom vede ce te înconjoară. Cercetarea întreabă ce lasă în urmă.”

**2:25 · Afacerea.**
„Cetățeanul nu plătește și nu vede reclame. Plătesc instituțiile care prioritizează controale și cei care cumpără o casă și vor raportul de mediu. În Marea Britanie, o companie de astfel de rapoarte, Groundsure, s-a vândut cu 170 de milioane de lire.”

**2:45 · Cererea.**
*(Arătați banda de test.)*
„La naștere, statul verifică sângele bebelușului. Noi cerem să verifice și apa din biberon. Un județ, șase luni: un test gratuit pentru fiecare nou-născut din localitățile fără apă raportată. Fiecare test îi spune unei familii ce bea copilul și completează harta. Maria nu trebuie să devină expertă în nitrați. Trebuie doar să afle la timp.”

## 5. Slide-uri (8, cu cel mult 12 cuvinte fiecare)

1. Un pahar cu apă limpede: „Pare curată.”
2. „1 din 12 nou-născuți” + sursa
3. Trei insule separate: aer, apă, mâncare
4. Ecranul „Locul meu”
5. Ecranul „Ce mănânc”
6. Harta golurilor: „135 de probe: 14 sau 40?”
7. Cine plătește
8. „Testul biberonului. Un județ. Șase luni.”

## 6. De ce noi și ce există deja

| Cine | Ce a dovedit | Ce nu face pentru Maria |
|---|---|---|
| **Yuka** | [85 mil. de utilizatori](https://www.the-star.co.ke/news/world/2026-07-15-is-tracking-your-food-purchases-good-for-your-health), venit din abonament, fără bani de la branduri | Nu știe ce apă sau ce aer ai |
| **IQAir** | Aerul poate fi înțeles dintr-o privire | Doar aer; sfaturile stau lângă butoane de cumpărare |
| **BreezoMeter** | Date publice + model bun = [achiziție Google, estimată de presă la ~225 mil. $](https://en.globes.co.il/en/article-1001456420) | Vindea companiilor, prin API |
| **Groundsure** | Raportul de mediu pentru imobile e o piață: [170 mil. £ în 2021](https://www.dlapiper.com/en/news/2021/01/dla-piper-advises-ati-global-on-gbp170-million-acquisition-of-groundsure) | Nu e gândit pentru sănătatea zilnică |
| **iwaspoisoned** | Rapoartele oamenilor ajung la autorități: [45 din 50 de state](https://publichealth.jmir.org/2017/3/e42), conform unui articol cu fondatorul coautor | Doar mâncare, fără mediu |
| **First Street** | Riscul de mediu [pe fiecare anunț Zillow](https://www.marketplace.org/story/2024/09/30/zillow-adds-climate-risk-score-to-property-listings) | Fără date pentru România |

**Poziția noastră:** „Yuka pentru tot ce te înconjoară, nu doar pentru ce pui în coș.” Nu spuneți „suntem primii din lume”; nu am verificat exhaustiv.

## 7. Modelul de venit (propunere)

1. **Licență instituțională:** DSP, consilii județene, operatori de apă. Primul client, pentru că are deja problema prioritizării.
2. **Raport de mediu pentru imobile:** aceeași fișă, în PDF, pentru cumpărători, notari și bănci. Aici poate crește.
3. **API:** farmacii, clinici, portaluri imobiliare. După ce datele sunt stabile.

Cetățeanul rămâne gratuit. Nu vindem date personale, nu luăm comision pe filtre de apă și nu livrăm scoruri pentru prețul asigurărilor. Comisionul pe kituri din planul vechi l-aș scoate: subminează exact încrederea pe care o vindem.

**De rezolvat înainte de primul leu:** API-ul gratuit Open-Meteo e [doar necomercial](https://open-meteo.com/en/terms), iar Open Food Facts cere atribuire și respectarea ODbL.

## 8. Întrebările grele

- **„E dispozitiv medical?”** Informează despre expunere și nu pune diagnostic. Încadrarea juridică trebuie confirmată de un specialist înainte de lansare.
- **„Cât de bun e modelul?”** AUC ≈ 0,72 pe zone nevăzute, unde 0,5 e hazard. Bun ca să alegi **zone la nivel național**. În interiorul unui județ e aproape de hazard (0,55), pentru că sunt prea puține măsurători. Exact asta repară pilotul.
- **„Cât aduce modelul față de vecini?”** Puțin. Doar cu stațiile vecine, fără model, ies cam 37 de depășiri din 135, față de cam 40. Câștigul vine mai ales din poziția pe hartă, iar diferența nu e sigură.
- **„Ce ați obținut pe tumori?”** Un experiment pe date publice: AUC 0,896 (0,853–0,936) pe 310 noduli, față de 0,862 la o regresie simplă. Nu e sigur că rețeaua e mai bună. Etichetele sunt suspiciunea radiologilor, nu diagnostice. Detalii în `rezultate/NODULI.md`.
- **„MedGemma pune diagnostice?”** Nu. Nu e de nivel clinic; îl folosim în cercetare, cu medic.
- **„De ce nu un scor unic?”** Media ascunde pericolul: un aer bun poate masca o apă rea. Arătăm cel mai grav risc primul.
- **„Creați panică?”** Fiecare avertisment are o acțiune și un grad de certitudine. Fără roșu fără un pas următor.
- **„Rapoartele de simptome pot fi false.”** Corect. De aceea semnalul ajunge la un epidemiolog, nu la public, și nu numim localuri.
- **„Ce e gata?”** Datele sunt adunate și modelele de bază sunt testate. Produsul e prototip. Detecția de focare nu e validată pe date reale.
- **„De ce nu dați direct benzi?”** Arată adesea mai puțin decât laboratorul. O folosim pe scenă ca să arătăm ideea; în pilot, rezultatul vine de la laborator.
- **„Cât costă pilotul?”** Nu avem încă un preț. Depinde de laborator și îl stabilim cu DSP. Propunem Suceava: circa 1.000 de nou-născuți în șase luni, în 47 de localități.
- **„Și dacă nu merge?”** Dacă modelul nu bate regula „stația cea mai apropiată”, oprim modelul și publicăm. Testele rămân utile oricum.
- **„De ce n-ar face statul asta?”** Poate, iar datele sunt ale lui. Noi aducem legătura dintre ele și ecranul pe care îl înțelege Maria.

## 9. Ora de cod

Nu construim aplicația, ci **un singur drum care nu poate pica**:

- **0–10 min:** un JSON static cu 3 locuri (București, satul demo, un loc cu date lipsă) și 2 produse.
- **10–40 min:** cardul unic în cele două ecrane, pe telefon (vezi `INTERFATA.md`).
- **40–50 min:** harta cu stațiile ANAR, colorate.
- **50–60 min:** fără cod nou. Filmăm ecranul ca rezervă.

Fără login, fără API live, fără model rulat pe scenă. Spunem deschis că e prototip cu date precalculate.

## 10. De verificat de echipă

- **Colegul doctorand:** acordul de a fi menționat și cele cinci câmpuri din `CERCETARE.md`.
- **Nu spuneți „MedGemma 28B”:** nu apare în sursele Google. Există 26B (MedGemma 2) și 27B (vechi).
- **Nu faceți „județul ascuns” pe scenă:** l-am testat, iar rezultatul e slab.
- **Surse confirmate pe 17.12.2026:** Nature Medicine 2025, rezumatul articolului („less than 2” și „an additional 17 percentage points”); Groundsure, comunicatul DLA Piper din 21.01.2021 (170 mil. £, vândut de Ascential către ATI Global).
- Repetați cele cinci cifre cu voce tare.
- Alegeți satul demo dintre localitățile cu o stație ANAR peste limită. **Izvoarele (Olt), din planul vechi, nu are nicio stație în setul ANAR.** Candidat mai bun: zona Stoenești–Dăneasa (Olt), unde două stații de mică adâncime (6,5 și 9,5 m) au mediana pe patru ani de 125 și 161 mg/l. Spuneți „stația de monitorizare din zonă”, nu „fântânile din sat”.
- Nu folosiți decese PM2.5 pentru România: nu am găsit cifra în paginile EEA citite.
- Nu modificați răspunsul la „ce e gata”.
