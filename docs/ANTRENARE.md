# Cine ce antrenează și ce pregătește

Actualizat 17.12.2026. Scorurile finale se trec aici după testul unic. Până atunci nu intră în pitch.

## 1. Cine ce face

| Cine | Modelul | Unde rulează | Ce trebuie să bată | Stare |
|---|---|---|---|---|
| **Mario** | Noduli pulmonari, ResNet-18 3D (`scripts/medical/`) | laptopul lui (M2 Pro) | AUC 0,863, reperul publicat | **gata: AUC 0,896** (0,853–0,936), vezi `docs/rezultate/NODULI.md` |
| **Matei** | mmBERT pe alertele RASFF (`notebooks/matei_mmbert_rasff.ipynb`) | Colab cu GPU sau laptop cu NVIDIA | macro-F1 0,67 (SVM); îl păstrăm de la **0,72** | **gata: 0,650** (0,615–0,707), 82,7% corecte. Nu trece pragul, deci rămâne SVM-ul |
| **Rareș** | MedSigLIP și DINOv2 pe noduli (`notebooks/rares_medsiglip_noduli.ipynb`) | Colab cu GPU sau laptop cu NVIDIA | AUC 0,896, modelul lui Mario | de pornit |

**Se verifică acum cu scripturile din `scripts/baselines/`, fără antrenare nouă:** nitrați (Random Forest + vecini), RASFF cu SVM, prognoza RASFF, NOVA.

**Nu antrenăm acum:** MedGemma (placă mare, câștig nesigur), detectorul de focare (nu avem date reale), asistentul (folosește surse).

## 2. Ce pregătiți

**Matei**
1. Cont Google, apoi deschizi [notebook-ul în Colab](https://colab.research.google.com/github/razvanstf31/healthon/blob/demo-si-modele/notebooks/matei_mmbert_rasff.ipynb).
2. `Runtime > Change runtime type > GPU`, apoi `Run all`. Datele se descarcă singure.
3. Trimiți: `predictii_matei.csv` și `raport_matei.json`.

**Rareș**
1. Cont Hugging Face: apeși „Agree” la [google/medsiglip-448](https://huggingface.co/google/medsiglip-448), apoi faci un token de tip **Read**. Tokenul nu se trimite nimănui și nu ajunge în repo.
2. Cont Google, apoi deschizi [notebook-ul în Colab](https://colab.research.google.com/github/razvanstf31/healthon/blob/demo-si-modele/notebooks/rares_medsiglip_noduli.ipynb).
3. `Runtime > Change runtime type > GPU`, apoi `Run all`. Lipești tokenul când ți-l cere. Datele se descarcă singure.
4. Trimiți: toate fișierele `predictii_rares_*.csv` și `raport_rares.json`.

**Nu închideți fila Colab** cât rulează, altfel sesiunea se poate opri.

**Colab sau laptop?** Colab, dacă laptopul nu are placă NVIDIA. Modelele se descarcă acolo, deci netul nostru contează puțin. Dacă ai placă NVIDIA și Python, rulezi direct din folderul copiat de pe stick.

**Ceilalți:** vedeți `docs/CONTRACT-DEMO.md` pentru datele din demo și `app/` pentru interfață. Nu lucrați doi la același folder.

## 3. Regulile, ca să nu compromitem rezultatul

1. Toți folosesc împărțirea făcută de `scripts/antrenare/pregateste_date.py`.
2. Etichetele de test nu sunt în fișierele primite. Scorul final se calculează o singură dată, la Mario, cu `scripts/antrenare/evalueaza.py`.
3. Trimiteți fișierele, nu capturi de ecran.
4. Cine nu bate reperul simplu nu intră în pitch. Spunem asta deschis.
5. La noduli, etichetele sunt suspiciunea radiologilor, nu diagnostice. Nu spunem „detectăm cancerul”.

## 4. Stick-ul

Copiați folderul `antrenare-healthon/` pe laptop și lucrați acolo. **Nu ștergeți și nu formatați nimic:** folderul `teralis/` de pe stick e, după README-ul lui, singura copie a datelor.
