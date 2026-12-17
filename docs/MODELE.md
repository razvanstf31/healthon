# Modelele gata de folosit

Stare la 17.12.2026. Fișierele antrenate stau în `datasets/_modele/` (nu sunt în git); se refac cu scripturile de mai jos.

| Model | Ce face | Rezultat pe date nevăzute | Unde se vede |
|---|---|---|---|
| **Nitrați** (Random Forest + stații vecine) | ordonează comunele și orașele după riscul estimat al zonei | AUC 0,722; cam 40 de depășiri din 135 de probe, față de 14 la întâmplare și 37,5 doar cu vecinii | `demo/prioritati.json` |
| **Alerte RASFF, produsul** (SVM pe titlu) | spune categoria produsului din titlul alertei | 82,9% corecte, macro-F1 0,675, pe 4.583 de alerte | linia de comandă |
| **Alerte RASFF, pericolul** (SVM pe titlu) | spune tipul pericolului din titlul alertei | 91,9% corecte (88,3–95,2), macro-F1 0,776 (0,675–0,849), pe 248 de alerte | linia de comandă |
| **Noduli pulmonari** (ResNet-18 3D) | separă suspiciunea mare de cea mică | AUC 0,896 (0,853–0,936) pe 310 noduli; o regresie simplă: 0,862 | [rezultate/NODULI.md](rezultate/NODULI.md) |

În lucru: MedSigLIP pe noduli (Rareș). Intră doar dacă bate cifra de mai sus pe același test.

**Încercat și respins:**
- **mmBERT pe categoria produsului** (Matei): macro-F1 0,650 (0,615–0,707) și 82,7% corecte, față de 0,675 și 82,9% la SVM, pe aceleași 4.583 de alerte. Diferența de macro-F1 e între −0,057 și +0,026, deci nu putem spune că unul e mai bun. Pragul stabilit dinainte era 0,72, așa că rămâne SVM-ul, care e mai mic și mai rapid.
- **Relieful și distanța până la apă, la nitrați:** AUC +0,012, sub pragul nostru de +0,02 (`scripts/baselines/nitrati_relief.py`).

## Lista „unde testăm întâi”

`demo/prioritati.json`: 68 de comune și orașe fără apă distribuită raportată la INS, aflate în primele 10% din țară ca risc estimat. Au 220.629 de locuitori și 1.538 de nașteri în 2025. Ordinea ține cont și de numărul de nașteri.

- **E o listă de zone, nu de fântâni.** În interiorul unui județ, modelul e aproape de hazard (AUC 0,55), deci nu spunem că o comună e mai riscantă decât vecina ei.
- Estimarea e pentru o fântână tipică, de 10 m. Cu 6 sau 15 m, ordinea rămâne practic aceeași.
- 42 din cele 68 au deja o stație peste limită la cel mult 10 km. La 20, fișa spune „necunoscut”: acolo modelul adaugă ceva.
- Nu se suprapune cu lista celor 157 de localități goale: doar 7 sunt în ambele.

## Limite la alerte

- Pericolul: antrenat pe 1.014 alerte, mai ales legate de România, deci nu e un eșantion reprezentativ. Grupa „altele” iese slab (2 din 13), iar „contaminanți chimici” 4 din 8.
- Titlurile în română merg des, nu mereu. La proba noastră, „telemea de oaie” a ieșit la carne, iar „lapte nedeclarat” la compoziție în loc de alergeni.

## Scanarea: ce folosește și cât de bine merge

Rulează pe laptop, în `app/server/`. Nu cere nicio cheie. Pozele stau doar în memorie și se uită după răspuns.

| Ce pozezi | Cum citim | De unde vin datele | Ce am măsurat |
|---|---|---|---|
| **Cod de bare** | ZXing | Open Food Facts: 46.102 produse salvate local, apoi API-ul lor gratuit | testele automate, și pe coduri rotite |
| **Eticheta**, când produsul nu are date | OCR + reguli pentru ingrediente | poza | testele automate, pe text și o etichetă desenată |
| **Cutia de medicament** | OCR + potrivire cu nomenclatorul; expirarea din Data Matrix | Nomenclatorul ANMDMR, 7.521 de medicamente | 60 din 60 pe cutii **desenate de noi**; niciun medicament inventat pe 85 de poze fără medicamente |
| **Farfuria** | SigLIP local, 42 de feluri, multe românești | sfatul vine din regulile noastre, nu de la model | pe 128 de poze din Food-101, 16 feluri: primul răspuns corect la 111 (87%), între primele trei la 126 (98%); 0 din 31 de poze fără mâncare luate drept mâncare |

Limite, spuse deschis:
- **Cutiile reale sunt mai grele decât cele desenate.** Din câteva poze reale, Aspirin a ieșit bine, două cutii străine doar după substanță, iar una, mică și neclară, deloc. Probați cutiile de pe scenă înainte.
- **OCR-ul bun e cel din macOS** (Vision). Pe alt sistem se folosește Tesseract, mai slab: 10 din 12 pe cutiile desenate și un singur nume din 5 pe poze reale, față de 4 din 5 la Vision.
- **Pe farfurii românești** am verificat cu ochiul câteva poze: primul răspuns a fost bun la 8 din 9 papanași, 8 din 9 mămăligi, 5 din 8 sarmale și 4 din 6 mici (restul au ieșit cârnați). Aplicația arată mereu și alte două variante, iar omul alege.
- Nu ghicim calorii, doze sau interacțiuni. La două cutii cu aceeași substanță, trimitem la farmacist.

Opțional, farfuria poate merge prin Groq, cu o cheie gratuită (`GROQ_API_KEY` în `app/.env.local`, niciodată în repo). Atunci poza cu mâncarea pleacă la ei și aplicația spune asta. Cu cheie reală nu am testat încă. Pozele cu medicamente nu pleacă niciodată de pe laptop.

Gemini gratuit nu e o variantă: [termenii lor](https://aistudio.google.com/docs/terms) nu permit planul gratuit pentru utilizatori din UE.

## Cum se rulează

```
python scripts/modele/nitrati_prioritati.py datasets datasets_nou demo/prioritati.json
python scripts/antrenare/pregateste_pericol.py datasets_nou/alimente/rasff_etichete.csv datasets datasets/_antrenare/matei/rasff_pericol_antrenare.csv
python scripts/modele/rasff_final.py antreneaza datasets
python scripts/modele/rasff_final.py prezice datasets "Salmonella in frozen chicken from Poland"
```
