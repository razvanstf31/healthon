# Expozom.ro: planul unificat

> **Actualizat 17.12.2026:** avem o singură oră de cod, iar prioritatea e pitch-ul. Acolo unde diferă, documentele noi au prioritate:
> [pitch](docs/PITCH.md) · [analiza ML](docs/ML.md) · [interfața](docs/INTERFATA.md) · [cercetarea medicală](docs/CERCETARE.md).
> Schimbat: fără scor unic „62/100”, M1 ca prioritizare și nu ca valoare în mg/l, M3 înlocuit cu o medie pe 12 luni.

Fuziunea a cinci surse din folderul proiectului:
- `Expozom.ro — Documentația proiectului.docx`: fântâni, sate, nitrați, rolurile din aplicație;
- `healthon-doza-research-si-plan.md`: „Doza”, RASFF, modelele M1–M4, sursele testate;
- `MVP.md`: ExpoTwin și Sentinel, scanarea de cod de bare, focarele, juriul;
- `rotaru.md`: EXPOZ, scorul zilnic, diversitatea alimentară ca indicator pentru microbiom;
- `healthon.md`: brief-ul inițial, refolosirea teralis.

---

## 1. Ideea într-o frază

**Aerul, apa și mâncarea ne afectează sănătatea împreună, dar sunt măsurate separat. Expozom.ro le pune pe aceeași hartă: un singur scor și o singură acțiune pentru fiecare om, plus semnale timpurii și predicții pentru DSP și IBA.**

Fraze de pitch:
- „Nu putem testa milioane de fântâni sau fiecare produs. Dar le putem estima pe toate și apoi testăm exact unde contează.”
- „Fiecare utilizator e un senzor: scanează, fotografiază, raportează. Harta devine mai precisă pentru toți.”
- „Unde nu știm, scrie «necunoscut», niciodată «fără risc».”
- „Gratuit pentru cetățeni, mereu, fără reclame.”

**Publicul țintă e larg:** orășeanul (aer, alimente, focare), omul de la sat (fântână, sobă, arsen, radon), părintele de sugar, gravida, astmaticul, vârstnicul, precum și nepotul de la oraș care are grijă de bunici.

---

## 2. Principiul de design: multe funcții, un singur ecran simplu

Omul vede **o singură cifră și o singură acțiune**. Detaliile se deschid doar dacă le cere. Rolul profesional se alege dintr-un comutator. Cetățeanul nu vede nimic tehnic.

### Aplicația pentru cetățean: 3 butoane mari

| Tab | Ce face | Ce vede omul |
|---|---|---|
| **📍 Locul meu** | Harta teralis, cu localizare GPS sau căutare de adresă. Deschide **Fișa de expunere**. | „Azi: 62/100. Aer prost până mâine seară, nu aerisi dimineața.” |
| **🛒 Ce mănânc** | Scanare de cod de bare (Open Food Facts) și, opțional, poza mesei | „Ultraprocesat (NOVA 4), 3 aditivi, ⚠️ produs similar retras în UE luna asta” |
| **🤒 Cum mă simt** | Raportare de simptome în 10 secunde: digestiv sau respirator, opțional ce ai mâncat și unde | „Mulțumim! Alți 4 oameni din zonă raportează la fel. DSP a fost anunțat.” |

În plus:
- **Asistentul AI** răspunde cu text sau cu vocea, citează sursa și nu pune diagnostice. Exemplu: „Pot face laptele praf cu apa din fântână?”
- **6 întrebări la prima deschidere** (sursa de apă, încălzirea, sugar sau sarcină, fumători în casă, parter, astm sau alergii). Scorul și acțiunea se personalizează pe baza lor.

### Fișa de expunere: 5 straturi, pentru orice localitate (~3.180 UAT) sau adresă

| Strat | Sursă | Static / dinamic |
|---|---|---|
| **Apă** | modelul de nitrați + DSP/MS + procentul fără rețea (INS) | static + alertă după ploi |
| **Aer** | EEA PM2.5 la 1 km + prognoza Open-Meteo pe 3–4 zile + Sensor.Community | dinamic |
| **Alimente** | alerte RASFF și ANSVSA relevante local + ce ai scanat | dinamic |
| **Mediu** | industrie pe o rază de 5 km (registrul UE al emisiilor), arsen, radon (zonele documentate, altfel „necunoscut”) | static |
| **Sezon** | polen și ambrozie, caniculă, UV, monoxid de carbon de la sobe | dinamic |

### Funcții care îl fac pe om să revină

- **Alertă după ploi și inundații:** „După ploile de săptămâna asta, nu folosi apa din fântână pentru bebeluș până nu o testezi.”
- **Prognoza aerului pe 3 zile:** când să aerisești și când e bine să ieși la alergat.
- **Polen și ambrozie, caniculă, UV:** alerte pentru alergici, vârstnici și copii.
- **Retrageri de produse:** „Un produs pe care l-ai scanat a fost retras.”
- **Modul Familie:** urmărești localitatea bunicilor și primești alertele lor.
- **Partajare pe WhatsApp:** fișa ajunge la familie într-o atingere.
- **Ghiduri „ce faci”:**
  - fierberea NU elimină nitrații;
  - unde testezi apa și cât costă (250–450 lei);
  - semnele intoxicației cu monoxid de carbon.
- **Microbiom, ca indicator:** câte plante diferite mănânci pe săptămână și cât de ultraprocesat e coșul tău. În pitch spunem clar că e un indicator aproximativ.
- **Inspectorul de fântână din poză:** fotografiezi fântâna, iar AI-ul verifică rubrica DSP (capac, distanța față de latrină și grajd, ghizdul).
- **Banda de test fotografiată:** citim culoarea benzii de nitrați, iar măsurătoarea apare pe hartă.

### Rolurile profesionale (comutator)

| Rol | Ce primește |
|---|---|
| **Medic de familie / farmacist** | Expunerile localităților de pe lista lui și un raport PDF pentru pacient, pentru consiliere preventivă în farmacie |
| **DSP** | Cockpit județean: focare de simptome, alerte de aer, unde să trimită prelevările, simulatorul de investiții, briefing săptămânal |
| **IBA** | Lanțul alimentar: tendințe pe pericol și pe țara de origine, prognoza alertelor pentru luna viitoare, radarul contaminanților emergenți, România comparată cu UE |

---

## 3. Modelele antrenate de noi

| # | Model | Ce învață | Date | Rol |
|---|---|---|---|---|
| **M1** | **Nitrați în fântâni** (LightGBM cu cuantile 0,1/0,9 + P(>50 mg/l) + SHAP, care produce fraza „De ce?”) | concentrația din pânza freatică, din teren, climă, animale, populație | EEA Waterbase din 9 țări + CORINE, DEM, WorldClim, GLW4, GHSL | Cetățean, DSP |
| **M2** | **Clasificator de pericole alimentare** (XLM-RoBERTa) | pericolul, severitatea și categoria din text liber | 33.972 notificări RASFF | IBA, retragerile ANSVSA pe hartă |
| **M3** | **Prognoza riscului alimentar** (LightGBM) | riscul unei alerte grave luna viitoare, pe categorie și țară de origine | RASFF + meteo din țara de origine | IBA, DSP (unde se fac probe) |
| **M4** | **Detector de focare din simptome** (ST-DBSCAN / scan statistic) | grupări neobișnuite de simptome în spațiu și timp | rapoartele cetățenilor (sintetice în demo) | DSP, CNSCBT |
| **M5** | **Anomalii de aer local** | abaterea senzorilor cetățenești față de fondul CAMS | Sensor.Community + Open-Meteo | Cetățean, DSP |
| **M6** | **Clasificator NOVA** (LightGBM) | gradul de ultraprocesare pentru produsele fără etichetă NOVA | Open Food Facts, peste 900k produse | Cetățean (Ce mănânc) |
| **M7** | **Radarul contaminanților emergenți** | substanțe noi care cresc brusc în alerte | detaliile RASFF | IBA |
| bonus | tipuri de localități (k-means), învățare activă („unde testăm următorul”), inspectorul de fântână (vision LLM) | | | DSP |

**Bucla de date:** utilizatorul testează sau raportează, datele intră în model, harta devine mai precisă, iar DSP-ul vede unde un test nou ar ajuta cel mai mult.

---

## 4. Datele pentru DSP și IBA (partea „decizii”)

- **Cifra națională:** „estimăm între X și Y sugari în localități cu apă de fântână probabil peste limită”. Se calculează însumând pe toate UAT-urile: P(NO₃>50) × numărul de sugari × procentul fără rețea de apă.
- **Simulatorul de investiții:** alegi o comună, pui „fără rețea” la 0 și vezi câți sugari ies din risc. Rezultă un clasament al investițiilor în rețeaua de apă.
- **Povara atribuibilă aerului:** decese premature atribuibile PM2.5, pe județ (funcția OMS + decesele din Eurostat). Valorile β trebuie verificate înainte de pitch.
- **Focare în câteva ore, nu în zile:** clustere de simptome legate de un loc sau un produs (M4), cu alertă automată.
- **Lista de țintire pentru probe:** unde și ce să testeze DSP/IBA (M1, M3 și învățarea activă).
- **Radar emergent și prognoza lunii viitoare** pentru IBA (M3, M7).
- **Briefing săptămânal generat automat,** cu surse citate.
- Toate datele sunt agregate și anonimizate, cu consimțământ, conforme GDPR.

---

## 5. Stack și ce refolosim din teralis

| Teralis | Expozom |
|---|---|
| Căutare de oraș, coordonate sau întrebare | Rămâne; selecția deschide fișa |
| Poligon / punct | Click pe punct; raza de 5 km pentru industrie |
| Straturile PUG, inundații | Nitrați, incertitudine, PM2.5, arsen, radon, industrie, alerte, focare |
| Cardul cu regulile zonei | **Fișa de expunere** |
| Rezumatul cu „necunoscut” | Rămâne identic |
| Agentul cu citări | **Asistentul de expunere** (`get_fisa`, `get_punct`, `prognoza`, `scan_produs`) |
| Raportul PDF | Raportul pentru medic sau farmacist |
| Selectorul de context | Comutatorul Cetățean / Medic / DSP / IBA |

**Contractul fișei (JSON):** cel din docx, completat cu `alimente` (alertele RASFF locale), `focare` (clusterele active) și `aer_prognoza` (3 zile).

**API-uri:** Open-Meteo (aer, polen, UV, meteo; fără cheie), WAQI (stațiile ANPM), Sensor.Community, RASFF (endpoint nedocumentat), Open Food Facts, EEA (Waterbase, PM2.5 la 1 km, registrul industrial), INS Tempo, Eurostat, vision LLM pentru poze.

---

## 6. Plan pe 8 ore, 4 oameni

**Nucleul, care nu se taie:**
1. fișa cu aer, apă și alimente pe harta teralis;
2. M1 (nitrații) și cifra națională;
3. cele 3 taburi pentru cetățean (scanarea cu Open Food Facts și raportarea de simptome);
4. cockpitul DSP cu focarele (M4);
5. M2 pe datele RASFF pentru stratul IBA.

| Persoană | Răspunde de |
|---|---|
| **P1, ML pe date tabulare și geo** | M1 + SHAP + cifra națională, apoi M3 |
| **P2, date și ML pe text** | ingestia (RASFF, Open-Meteo, INS), M2, M4 cu date sintetice, simulatorul |
| **P3, interfața (fork teralis)** | fișa, cele 3 taburi, comutatorul de rol, scanarea, alertele, PDF-ul |
| **P4, asistent și pitch** | asistentul, ghidurile „ce faci”, inspectorul de fântână, slide-urile, video de rezervă |

**Puncte fixe:** integrarea la ora 3, înghețarea funcțiilor la 5:30, video de rezervă la ora 7.

**Ordinea tăierilor:** M7, M5, poza mesei, întrebările vocale, k-means, apoi M3. Nucleul de mai sus rămâne.

---

## 7. Demo de 3 minute

| Timp | Ce arătăm |
|---|---|
| 0:00–0:20 | **Cifra națională**: „între X și Y sugari…” |
| 0:20–0:40 | Problema: aer, apă și mâncare măsurate separat; satul invizibil pentru rețelele de monitorizare |
| 0:40–1:10 | **Locul meu**: sala (Calea Șerban Vodă 206) cu aerul de acum, apoi Izvoarele (Olt) cu nitrații și „De ce?” |
| 1:10–1:35 | **Ce mănânc**: scanăm un produs pe scenă, primim scorul și alerta RASFF |
| 1:35–2:05 | **Cum mă simt**: 3 telefoane raportează, pe cockpitul DSP se aprinde un cluster și pleacă alerta. Testul live cu banda de nitrați apare pe hartă. |
| 2:05–2:35 | **Decizii**: simulatorul DSP, prognoza IBA, PDF-ul pentru medic sau farmacist |
| 2:35–3:00 | Venit fără abonament + pilot cu un DSP județean și IBA + plan pe 6 luni |

**Pe scenă:** benzi de test pentru nitrați (~20 lei), un pahar cu apă, un produs de scanat, 3 telefoane, video de rezervă.

---

## 8. Model de venit (cetățeanul nu plătește niciodată)

| Sursă | Cine plătește |
|---|---|
| Raport de mediu pentru imobile | cumpărători, agenții, notari, bănci (în UK un astfel de raport costă ~50–93 £) |
| Licență instituțională | DSP, consilii județene, primării |
| Kituri și laboratoare | comision; fiecare test aduce date noi |
| Granturi și CSR | fonduri UE, companii (inclusiv HELCOR) |
| Date agregate | operatori de apă, cercetători |

**Reguli:** fără reclame, date personale nevândute, nimic folosit la stabilirea prețurilor de asigurare.

---

## 9. Mesaje pentru juriu

| Membru | Ce îi arătăm |
|---|---|
| Rogobete (Ministerul Sănătății) | integrare cu strategia de digitalizare 2026–2030 și cu strategia de prevenție; date pentru registre |
| Lavinia Rusu (CNSCBT) | focare detectate în câteva ore (M4) |
| Poiană (CMR, endocrinolog) | nitrați și sugari, perturbatori endocrini; „estimare de risc, nu diagnostic” |
| Jinga (UMFCD) | model explicabil (SHAP), validare pe blocuri geografice; AI-ul ajută medicul, nu îl înlocuiește |
| Juriul de la Farmacie + organizatorul | farmacia ca punct de consiliere și de distribuție a fișei |
| Anca Pop (HELCOR) | Baia Mare, metale grele; nutraceutice și siguranță alimentară |
| Hotoboc (PALMED) | model de venit și legătura cu clinicile private |
| Cristea (MPR) | personaje (bunica de la sat, mama din oraș), demo live, Modul Familie |

---

## 10. Riscuri

| Risc | Plan de rezervă |
|---|---|
| Prea multe funcții pentru 8 ore | Nucleul din secțiunea 6 + ordinea tăierilor |
| **EEA (sdi/Waterbase) răspundea cu 503 aseară** | Încercăm descărcarea la prima oră. Dacă pică, folosim nitrații din documentele DSP/MS și din literatură, pe 2–3 județe, iar M1 devine „direcție”. |
| Endpoint-ul RASFF nedocumentat | Date salvate local înainte de eveniment |
| Codul teralis nu e permis | Leaflet/MapLibre + aceeași fișă |
| Datele de focar sunt sintetice | Spunem deschis asta în pitch |
| Stigmatizare, afirmații medicale | Celule de câțiva km, „risc estimat”, „necunoscut” în loc de „fără risc” |
| Demo-ul cade | Video înregistrat la ora 7 |

Sursele complete sunt în documentele originale (docx și `healthon-doza-research-si-plan.md`).
