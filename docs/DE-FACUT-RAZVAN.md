# Razvan: ce avem nevoie de la tine

Actualizat 17.12.2026, după ce am unit branch-ul tău `pitch-ml-interfata` în `demo-si-modele`. `main` e neatins.

## 1. Acum, pe stick

- [x] Tot folderul `datasets_nou/` e pe stick, verificat. RASFF e parțial (1.623 de notificări) și se descarcă în continuare.
- [x] CSV-ul făcut de `scripts/descarcare/rasff_etichete.py`, cu tipul pericolului. Cu el, Matei poate antrena al doilea model.
- [x] **Nu intră: +0,013 la 50 mg/l, 0 la 25 mg/l.** Rezultatul de la `scripts/baselines/nitrati_sol.py`: AUC cu sol și fără sol. Solul intră doar dacă aduce peste 0,02, regula din `ML.md`.

**Nu șterge și nu formata stick-ul.** După README-ul lui, `teralis/` e singura copie. În `antrenare-healthon/` sunt fișierele pentru Matei și Rareș.

## 2. În `docs/PITCH.md`

Am rulat din nou scripturile tale și cifrele din date se confirmă (`docs/rezultate/CIFRE.md`). De schimbat doar formulări:

- [x] **„14 sau 40”**: doar cu stațiile vecine, fără model, ies 37,5. Pregătește răspunsul: câștigul vine mai ales din poziția pe hartă.
- [x] **„157 de localități”**: sunt comune și orașe, iar cifra ține de pragul de 10 km. La 15 km sunt 58, la 20 km sunt 17. Spunem mereu „la 10 kilometri”.
- [x] **„Azi știm ce zone din țară sunt în pericol”**: „estimăm”, ca în restul textului.
- [x] **Surse de deschis și confirmat:** Nature Medicine („17 vs. sub 2”) și Groundsure (170 mil. £). Nu le-am verificat.
- [ ] **Partea cu tumorile:** acordul doctorandului și câmpurile goale din `CERCETARE.md`. Avem acum un rezultat al nostru, vezi mai jos.

## 3. Ce e gata, ca să nu lucrăm de două ori

- **Interfața** e în `app/` și citește direct din `demo/`. Dacă schimbi `demo/date.json`, se schimbă și aplicația. Pornire: `cd app && npm install && npm run dev`.
- Am păstrat pragul tău de 15 la aer. Mărcile produselor nu apar pe ecran.
- **Noduli pulmonari:** AUC 0,896 pe 310 noduli de test (interval 0,853–0,936). Reperul publicat e 0,863, iar o regresie simplă ia 0,862, deci diferența nu e sigură. Ce putem spune pe scenă: `docs/rezultate/NODULI.md`.
- **Matei** antrenează mmBERT pe RASFF, **Rareș** MedSigLIP pe noduli: `docs/ANTRENARE.md`. Nu le porni și tu.

## 4. Repo-ul

- [ ] Fă-l privat **după** ce Matei și Rareș au terminat de rulat notebook-urile. Până atunci ele descarcă datele din linkuri publice.
- [x] Lucrează mai departe din `demo-si-modele`: `git fetch && git switch demo-si-modele`.
