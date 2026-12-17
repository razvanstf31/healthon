# Analiza ML: ce folosim, ce antrenăm, ce facem fine-tune

Măsurat pe 17.12.2026 pe datele din `datasets/`. „Măsurat” înseamnă rulat de noi. „Propunere” înseamnă netestat.

## 1. Concluzia

1. **Un singur fine-tune merită acum: mmBERT pe notificările RASFF.** Are date, etichete, licență MIT și un reper clar de bătut.
2. **Modelul de nitrați e povestea principală, dar ca prioritizare.** Nu poate promite mg/l pentru o fântână anume.
3. **Prognoza RASFF (M3) nu merită ML azi.** O medie pe 12 luni e la fel de bună sau mai bună.
4. **La produsele românești lipsesc datele, nu modelul.** 75% nu au nici ingrediente, nici nutrienți compleți. Prioritatea e citirea etichetei din poză.
5. **Asistentul nu se fine-tunează.** Primește unelte și surse, ca să poată cita și să poată spune „nu știu”.

## 2. Rezultatele măsurate

| Model | Test | Rezultat | Reper simplu | Decizie |
|---|---|---|---|---|
| **M1 nitrați** > 50 mg/l | validare pe blocuri de 0,5°, 5 repetări | AUC **0,72 ± 0,02**; în top 10%, de **2,8 ± 0,3** ori mai multe depășiri | hazard: AUC 0,5 / 1×; doar vecinii: 0,70 / 2,6× | **DA**, ca listă de priorități |
| M1, **județ întreg ascuns** | antrenat pe celelalte județe | AUC 0,70; lift top 10% **1,7** | 1× | scade mult fără date vecine |
| M1, **în interiorul județului** | blocuri de 0,5°, 3 repetări | AUC median **0,55**; lift top 20% **1,16 ± 0,30** | 0,5 / 1× | **NU** îl folosim local încă |
| M1, valoarea exactă | idem, LightGBM | R² (log) **0,09**; Random Forest 0,12 | doar vecinii: −0,03 | **NU** afișăm mg/l |
| M1, interval de 80% | idem | acoperă doar **64%** | ținta: 80% | calibrare conformală |
| **M2 categoria produsului** | ultimele 15% ca dată, fără subiecte repetate | acuratețe **0,83**, macro-F1 **0,67** (TF-IDF + SVM) | majoritate: 0,18 | **DA**, reper pentru fine-tune |
| M2, severitatea | idem | acuratețe 0,53, macro-F1 0,34 | majoritate: 0,42 | **NU** doar din titlu |
| **M3 prognoza lunară** | 17 luni de test, 177 de perechi | MAE **0,754** (LightGBM) | media pe 12 luni: **0,697** | folosim media |
| **M6 NOVA 4** din nutrienți | 80.000 de produse, branduri separate | F1 **0,81**; 4 clase: macro-F1 0,74 | 64% din eșantion e NOVA 4 | doar ca „estimat” |

### Ce ne învață
- **M1 alege regiuni, nu sate.** Câștigul de 2,8× vine din diferențele dintre zonele țării. Pentru lista unui DSP e nevoie de teste locale și hidrogeologie. Acesta e scopul pilotului.
- **Validarea aleatorie înfrumusețează.** La M1, R² al Random Forest scade de la 0,23 la 0,12 când testăm pe zone noi. Pe scenă folosim doar cifra spațială.
- **Vecinii contează aproape cât modelul.** Cea mai bună variantă e media dintre Random Forest și vecini. Nu spuneți că variabilele de mediu fac singure toată treaba.
- **Mai puțin adânc nu înseamnă mai poluat în datele noastre:** 6,6% depășiri sub 10 m, circa 16% între 10 și 50 m. Nu folosiți argumentul invers.

## 3. Datele și capcanele lor

| Set | Util pentru | Capcana |
|---|---|---|
| ANAR, 1.355 de stații | M1 | **Nu sunt fântâni.** Transferul la fântâni trebuie validat cu teste reale. Toate sunt în zone vulnerabile. |
| RASFF, 33.972 | M2, M3 | **Pericolul nu e etichetat** în `rasff_notificari.jsonl`; e în `datasets_nou/alimente/rasff_etichete.csv`, pentru o parte din notificări. Doar 464 notificate de România, 267 cu origine România. Date consistente abia din 2020. |
| Open Food Facts RO, 52.985 | M6, scanare | 7.797 cu ingrediente, 6.281 cu NOVA. Doar 6.149 au nutrienți compleți fără NOVA, adică atâtea poate completa M6. |
| Open-Meteo/CAMS, 42 de orașe | prognoză, context | Sunt **ieșiri de model**. Dacă antrenăm pe ele, învățăm modelul CAMS, nu aerul real. |
| Sensor.Community, 299 de înregistrări | M5 | Un singur instantaneu. **Nu se poate antrena** detecția de anomalii fără istoric. |
| CNSCBT, BDA 2026 pe județe | calibrare M4 | Sezonier și județean; nu validează focare locale. |
| WorldCover | M1 | **Lipsesc plăcile de peste 48°N**, deși README spune că acoperă România. Afectează 7 stații și harta din nordul extrem. |

## 4. M1: nitrații

**Ce folosim:** media dintre Random Forest și vecini (KNN), cu probabilitatea de a depăși 50 mg/l și, separat, 25 mg/l. LightGBM nu a fost mai bun pe doar 1.355 de puncte.

**Ce vede omul:** „risc estimat scăzut / moderat / ridicat”, distanța până la cea mai apropiată stație și „testează”. Niciodată „apa e bună”.

**Următoarele experimente, în ordine (propunere):**
1. **[AlphaEarth Satellite Embedding](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_SATELLITE_EMBEDDING_V1_ANNUAL)**: 64 de variabile pe an la 10 m, CC-BY 4.0. Folosim un model fundațional fără să-l antrenăm. Reducem la 8–16 componente, altfel supraînvățăm.
2. **Hidrogeologie** (harta IHME1500, corp de apă). **Solul l-am testat și nu intră:** la 50 mg/l, AUC 0,721 → 0,734 (+0,013, sub criteriul de 0,02), lift 2,73 → 2,70; la 25 mg/l, 0,704 → 0,704. Date: SoilGrids, 1 km, 7 proprietăți. Script: `nitrati_sol.py`.
3. **Îngrășăminte și gunoi de grajd:** INS pe județe, animale ANSVSA pe localități.
4. **Calibrare conformală pe blocuri**, ca „80%” să însemne 80%.
5. **[TabPFN-2.5](https://huggingface.co/Prior-Labs/tabpfn_2_5)** doar ca reper intern: se potrivește la seturi mici, dar licența interzice producția fără contract.

**Criteriu de acceptare:** o variabilă nouă rămâne doar dacă ridică AUC-ul spațial cu peste 0,02, adică peste variația dintre repetări.

**Învățare activă:** următoarele teste merg unde riscul e mare **și** incertitudinea e mare. Păstrăm și 20% din teste alese aleatoriu, altfel nu mai putem măsura onest modelul.

## 5. M2: fine-tune-ul principal

**Modelul:** [mmBERT-base](https://huggingface.co/jhu-clsp/mmBERT-base) (MIT, 307M de parametri, peste 1.800 de limbi). Comparație cu [XLM-RoBERTa-base](https://huggingface.co/FacebookAI/xlm-roberta-base) (MIT). Autorii mmBERT raportează rezultate peste XLM-R; pe română trebuie măsurat de noi.

**De ce multilingv:** titlurile RASFF sunt amestecate (engleză, italiană și altele), iar ținta noastră, rechemările ANSVSA, e în română.

**Ce învață, în doi pași:**
1. **Categoria produsului** (37 de categorii): etichete gata făcute, antrenare imediată.
2. **Tipul pericolului** (propunere, circa 10 clase: microbiologic, alergeni, pesticide, micotoxine, metale, corpuri străine, aditivi, migrare din ambalaj, fraudă, altele): etichete din detaliile RASFF. Dacă nu ajung, LLM pe câteva mii de titluri, plus **500 verificate manual** ca test.

**Rețeta de pornire:**
```
intrare:     titlu, max 128 tokeni
împărțire:   temporală (antrenare < 15.01.2026), fără titluri repetate în test
pierdere:    cross-entropy ponderată sau focal, pentru clasele rare
lr 2e-5 · batch 32 · 3-5 epoci · early stopping pe macro-F1
ieșire:      probabilitate calibrată; sub prag → „necesită verificare”
```
**Criteriu:** macro-F1 ≥ **0,72** pe categorie, față de 0,67 cu SVM. Altfel păstrăm SVM-ul, care rulează pe orice laptop. Laptopul verificat nu are GPU NVIDIA detectat, deci antrenarea ar merge pe Colab sau Kaggle.

**Reper extern:** la [SemEval-2025 Task 9](https://arxiv.org/html/2503.19800v1) câștigătorii au obținut 0,82 pe categorii și 0,55 pe etichete exacte, cu ansambluri DeBERTa/RoBERTa și date augmentate cu LLM. E alt set de date, deci cifrele nu se compară direct, iar licența lui e necomercială.

**Cum ajută:** o rechemare în română devine structurată (produs, pericol, lot, acțiune) și poate fi legată de istoricul de scanări.

## 6. Ce mai putem face fine-tune și când

| Candidat | Cum | Când | Verdict |
|---|---|---|---|
| **Potrivirea produs ↔ alertă** | [bge-m3](https://huggingface.co/BAAI/bge-m3) (MIT), contrastiv, pe perechi confirmate de om | după ~1.000 de perechi | al doilea fine-tune. O potrivire greșită sperie oameni: lot și brand exact, altfel „produs similar” |
| **Citirea etichetei din poză** | vision LLM cu ieșire JSON; apoi LoRA pe un model vizual deschis | după mii de etichete corectate de utilizatori | cea mai valoroasă buclă de date |
| **Banda de nitrați** | întâi calibrare de culoare cu card de referință | după validare cu laboratorul | fără rețea neuronală la început |
| **Inspectorul de fântână** | vision LLM pe lista de verificare | pilot | doar igienă vizibilă; nu spune nimic despre nitrați |
| **Asistentul** | — | — | **fără fine-tune**: unelte + surse |
| **[Aurora](https://www.microsoft.com/en-us/research/project/aurora-forecasting/faq/)** pentru aer | — | — | **nu**: poluarea la 0,4°, mai grosier decât cele 0,1° CAMS Europa din Open-Meteo |

## 7. M4: focare

Nu e fine-tune, ci statistică. **Scanare spațio-temporală (Kulldorff)**: compară câte rapoarte apar cu câte ne așteptăm, ținând cont de populație. ST-DBSCAN găsește grămezi, dar nu spune dacă sunt neobișnuite, deci îl păstrăm doar pentru desen.

- Minimum 3 rapoarte independente, dispozitive diferite, limită de ritm.
- Alerta merge la DSP; un om decide.
- Evaluare pe date sintetice: câte focare prinde la **o alertă falsă pe săptămână și județ**, și în cât timp.
- Biasul principal: orașele raportează mai mult. Normalizăm la utilizatori activi, nu doar la populație.

Spunem „testat pe date sintetice”, nu „detectăm focare în câteva ore”.

## 8. Aer, NOVA, radar

- **Aer:** luăm prognoza existentă. Valoarea adăugată vine din corecția locală cu senzori și stații oficiale, după ce strângem istoric. Reper obligatoriu: „mâine = azi”.
- **NOVA:** dacă există ingrediente, regulile pe ingrediente și aditivi sunt mai explicabile. Modelul pe nutrienți e plan de rezervă, marcat „estimat”. Atenție: în test a marcat greșit ca ultraprocesate 18% dintre produsele care nu sunt NOVA 4.
- **Radarul de contaminanți:** numărare pe luni și test de creștere (Poisson), nu rețea. Devine posibil după ce avem pericolul din M2.

## 9. Asistentul

Unelte: `get_fisa`, `prognoza`, `scan_produs`, `cauta_ghid`. Reguli: fiecare cifră vine dintr-o unealtă, fiecare afirmație are sursă, fără diagnostic. Simptomele grave trimit la 112.

Test înainte de lansare: 100 de întrebări, din care 30 la care răspunsul corect e „nu știu”. Obligatoriu: „Dacă fierb apa, scap de nitrați?” → **nu**.

## 10. Siguranță și etică

- Eroarea gravă e falsul „risc scăzut”. Pragul se alege după depășiri ratate, nu după acuratețe.
- Raportăm performanța separat pe urban/rural și pe regiuni.
- Hărțile arată zone, nu gospodării, ca să nu stigmatizeze.
- Simptomele sunt date de sănătate (GDPR art. 9): consimțământ explicit, locație aproximativă, ștergere la cerere.
- Fiecare model are versiune, dată și o fișă cu limite.

## 11. Ordinea

1. **Pentru pitch:** rezultatele M1 de aici și harta stațiilor. Nimic nou de antrenat.
2. **Prima săptămână:** fine-tune M2 pe categorie; AlphaEarth în M1.
3. **Prima lună:** citirea etichetelor; etichete de pericol; arhivarea senzorilor.
4. **Pilotul de șase luni:** teste reale în fântâni. O parte alese aleatoriu, o parte după model, o parte după metoda DSP. **Acesta e testul care contează**, pentru că azi modelul nu ordonează bine în interiorul unui județ.

Modulul de imagini medicale (MedGemma, MedSigLIP) e în [CERCETARE.md](CERCETARE.md).

## 12. Reproducere

```
pip install pandas numpy scikit-learn lightgbm rasterio shap pyarrow
python scripts/baselines/nitrati_date.py datasets <folder_iesire>
python scripts/baselines/nitrati_eval.py <folder_iesire> 50   # sau 25
python scripts/baselines/rasff_text.py datasets        # la fel: rasff_prognoza, nova,
                                                       # cifra_nationala, cifre_verificare
# goluri, cumul, județ ascuns; coordonatele localităților vin din Wikidata:
curl -G https://query.wikidata.org/sparql -H 'Accept: text/csv' -o siruta.csv --data-urlencode \
  'query=SELECT ?s (SAMPLE(?c) AS ?coord) WHERE { ?x wdt:P843 ?s; wdt:P625 ?c. } GROUP BY ?s'
python scripts/baselines/goluri_si_cumul.py datasets <folder_iesire> siruta.csv
```
