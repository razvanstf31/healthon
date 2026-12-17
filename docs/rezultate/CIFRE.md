# Verificarea cifrelor din pitch

Rulat pe 17.12.2026, din `scripts/baselines/`, pe copia din `datasets/`. Rezultatele brute sunt în `datasets/_lucru/o_*.txt`. Statut: **DA** (se potrivește), **NU** (diferă), **N/V** (nu se poate verifica din date).

| Ce spune pitch-ul | Ce a ieșit la noi | Se confirmă? |
|---|---|---|
| 12.323 de nou-născuți în 2025 în localități fără apă distribuită | 12.323 din 145.725 nașteri (8,5%, adică 1 din 11,8) | DA |
| 527 de localități, 1,5 mil. oameni | 527 UAT, 1.500.802 oameni | DA, cu o nuanță (vezi mai jos) |
| 10,6% dintre stații peste 50 mg/l | 144 din 1.355 stații = 10,63% (mediana mediilor anuale) | DA |
| ANAR: 5.233 de valori, 548 peste 50 | 5.233 și 548 | DA |
| 42 din 42 orașe peste 5 µg/m³; 41 peste 10 | 42 peste 5, 41 peste 10 (acoperire 100%) | DA |
| București 2025: PM2.5 21 µg/m³ | 21,04 | DA |
| 157 localități, 367.848 oameni, 3.013 nașteri (fără apă și fără stație la 10 km) | 157, 367.848, 3.013 | DA |
| Cumul: 460 localități, 1,29 mil. fără apă și gaze | 460, 1.285.527 (nașteri: 10.381) | DA |
| Din care 95 fără medic de familie, 175.761 oameni | 95, 175.761 | DA |
| Boală diareică acută: 57.198 cazuri, +5,5% | 57198 și 5,5% în raportul CNSCBT 2026 (PDF) | DA |
| Control rural: 829 probe, 15% microbiologic, 13% chimic; 1.008 din 3.040 fără autorizație | toate cinci în informarea MS (docx) | DA |
| RASFF: 33.972 notificări, 17.670 „serious" | 33.972 rânduri; 17.670 „serious" | DA |
| Stoenești–Dăneasa: stații la 6,5 și 9,5 m, mediane 125 și 161 mg/l | F5 (6,5 m) 125,5; F6 (9,5 m) 161,25; ambele cu 4 ani de date | DA |
| M1: AUC 0,72 ± 0,02; top 10% de 2,8 ± 0,3 ori mai multe depășiri | AUC 0,722 ± 0,022; lift 2,76 ± 0,32 (media RF + KNN, 5 repetări, blocuri de 0,5°) | DA |
| Doar vecinii: AUC 0,70, lift 2,6 | KNN: AUC 0,696 ± 0,015; lift 2,61 ± 0,31 | DA |
| Județ întreg ascuns: AUC 0,70, lift 1,7 | 0,696 și 1,67 | DA |
| În județ: AUC 0,55, lift 1,16 ± 0,30 | 0,55 și 1,16 ± 0,30 | DA |
| R² (log) 0,09 (LightGBM), RF 0,12, KNN −0,03; interval 80% acoperă 64% | 0,091; 0,122; −0,034; 63,7% | DA |
| Mai puțin adânc nu înseamnă mai poluat: 6,6% sub 10 m, ~16% la 10–50 m | 6,6% (10 m); 15,7% și 15,9% | DA |
| M2 categoria: acuratețe 0,83, macro-F1 0,67, majoritate 0,18; severitate 0,53 / 0,34 / 0,42 | 0,828 / 0,674 / 0,183; 0,525 / 0,342 / 0,418 | DA |
| M3: LightGBM MAE 0,754, media pe 12 luni 0,697; 177 perechi | 0,754; 0,697; 177 perechi | DA |
| M6 NOVA 4: F1 0,81; macro-F1 0,74; 64% NOVA 4; 80.000 de produse | 0,812; 0,735; 64%; 80.000 | DA |
| 17 puncte procentuale vs. sub 2 (Argentieri et al., Nature Medicine 2025) | articol extern, nu e în `datasets/` | N/V |
| Groundsure vândut cu 170 mil. £ | sursă externă, nu e în date | N/V |
| 1.355 de stații | 1.355 după filtrarea `ND_WasRemoved` | DA |

## „14 sau 40", cât ar da doar vecinii

Top 10% din 1.355 stații = 135 de probe. Prevalența e 10,63%, deci la întâmplare: 135 x 0,1063 = **14,4**, adică „cam 14". Cu lista modelului (lift 2,76): **39,6**, adică „cam 40" (interval cu abatere standard: 35 până la 44). **Doar cu vecinii (KNN, fără model): 2,61 x 14,4 = 37,5**, adică cam 37 din 135. Modelul adaugă deci doar 2 depășiri în plus față de simplii vecini; diferența (0,15 în lift) e sub o abatere standard. Pe scenă „cam 40" e corect, dar cinstit e că aproape tot câștigul vine din poziția geografică. Dacă vi se cere „fără model", răspunsul e 37.

## Diferențe și semnalări

1. **„Localități" înseamnă UAT.** Cele 527 și cele 157 sunt unități administrative (în 527 intră 3 orașe/municipii, 524 comune), nu sate. O comună are mai multe sate. Înainte de scenă, spuneți „comune și orașe" sau lăsați „localități" doar dacă nu vi se cere precizarea.
2. **Cele 42 de orașe**: lista conține Buftea, care nu e reședință de județ, și București; `datasets/README.md` le numește „reședințe de județ". Cifra 42 e corectă, eticheta nu.
3. **Populația** a celor 157: suma pe grupe de vârstă din POP107D pe 2026 (domiciliu), nu recensământ. Cifra din pitch are deja avertismentul.
4. **Cele 157 depind de pragul de 10 km**: la 15 km sunt 58 (118.569 oameni, 963 nașteri), la 20 km sunt 17 (32.324, 252). Dacă cineva întreabă, spuneți pragul.
5. **Limita UE 10 µg/m³ (2030)** din pitch vs. 25 µg/m³ (limita actuală) în `CONTRACT-DEMO.md`: sunt ambele corecte, dar în aplicație pragul „ridicat" e 25, deci București (21) apare „moderat" în aplicație și „de peste 4 ori ghidul OMS" în pitch. Nu e greșit, dar un jurat poate întreba.

## Ce n-a mers la rulare

- `nova.py` folosește `zcat`, care pe macOS nu citește `.gz`. Rulat printr-o copie în `datasets/_lucru/nova_gz.py` cu `gzcat` și cu `perl` în loc de `awk` (aceeași logică de eșantionare: prima linie, fiecare a 8-a și toate rândurile cu `en:romania`), pentru că `awk`-ul din macOS a depășit 15 minute pe dumpul de ~12 GB și a fost oprit. Originalul nu a fost modificat.
- `nitrati_date.py` afișează erori `sys.excepthook` la ieșire (după ce a scris tot); rezultatele sunt complete.
- Scripturile care au mers la prima rulare, în două lanțuri paralele: `cifra_nationala`, `cifre_verificare`, `nitrati_date`, `nitrati_eval 50`, `goluri_si_cumul`, `rasff_text`, `rasff_prognoza`.
