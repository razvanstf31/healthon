# Cercetarea: de la expunere la boală și tumori

Stare la 17.12.2026: **un prim experiment gata**, pe noduli pulmonari din date publice (AUC 0,896 pe 310 noduli; vezi [rezultate/NODULI.md](rezultate/NODULI.md)). MedGemma nu a fost antrenat. Restul de mai jos e plan. Câmpurile `[ ]` le completează colegul doctorand.

## 1. Povestea într-o frază

**Expozom arată ce te înconjoară. Cercetarea noastră întreabă ce lasă în urmă în corp.**

Legătura cea mai bine susținută e plămânul:
- PM2.5 se asociază cu incidența cancerului pulmonar cu mutație EGFR, iar la șoareci poluanții favorizează tumorile: [Nature 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC7614604), 32.957 de cazuri EGFR.
- Radonul provoacă între 3% și 14% din cancerele pulmonare dintr-o țară: [OMS](https://www.who.int/news-room/fact-sheets/detail/radon-and-health).
- În România, 46.752 de oameni au murit în 2024 din cauza tumorilor, toate tipurile (INS, POP206C). **Nu** spunem că mediul le-a provocat.

## 2. Ce completează colegul

- Nume, universitate și acordul de a fi menționat: `[ ]`
- Tema exactă a doctoratului și tipurile de tumori: `[ ]`
- Ce există azi (date, articol, cod, rezultat): `[ ]`
- De unde vin imaginile și dacă există aviz de etică: `[ ]`
- O singură cifră publicabilă, cu setul de test: `[ ]`

Fără aceste răspunsuri, pe scenă vorbim doar despre experimentul nostru, nu despre rezultatele doctorandului.

## 3. Ce MedGemma folosim

**„MedGemma 28B” nu apare în sursele Google.** Nu scrieți numele pe slide. [Variantele reale](https://developers.google.com/health-ai-developer-foundations/medgemma):

| Model | Pentru ce | Resurse | Verdict |
|---|---|---|---|
| **MedSigLIP** | clasificare de imagini, fără text | mic | **începem aici**; Google îl recomandă la clasificare |
| **MedGemma 1.5 4B** | CT, RMN, lame histologice întregi | de verificat | **fine-tune pentru CT și histopatologie** |
| **MedGemma 2 4B (E4B)** | imagini 2D + text | o placă de 24 GB | rapoarte din radiografii 2D |
| **MedGemma 2 26B** | idem, mai capabil | o placă de 80 GB+ | doar comparație; probabil modelul la care vă gândiți |
| MedGemma 1 27B | generația veche | placă mare | nu |

Fișa MedGemma 2 spune că performanța pe CT, RMN și lame întregi nu e inclusă. „Mai nou” nu înseamnă deci „mai potrivit” pentru tumori. Chiar și pe unele teste 2D, versiunea 1.5 4B îl depășește pe 2 4B.

## 4. Experimentul de computer vision (propunere)

**Întrebarea:** poate un model medical deschis, adaptat, să ajute la evaluarea nodulilor pulmonari pe CT?

1. **Date:** [LIDC-IDRI](https://www.cancerimagingarchive.net/collection/lidc-idri/), 1.010 pacienți, CC BY 3.0, adnotați de patru radiologi.
2. **Reper:** rețea clasică (ResNet) pe decupajul nodulului.
3. **MedSigLIP înghețat + clasificator liniar.** Ieftin și rapid de verificat.
4. **MedGemma 1.5 4B + LoRA**, doar dacă pasul 3 lasă loc de mai bine.
5. **Test extern** pe alt spital sau alt set. Fără el, rezultatul rămâne de laborator.

**Reguli:**
- împărțire pe **pacient**, niciodată pe felie de CT;
- raportăm AUROC, sensibilitate la specificitate fixă, calibrare și intervale de încredere;
- separat pe sex, vârstă și aparat;
- criteriu: păstrăm MedGemma doar dacă bate reperul simplu pe testul extern.

**Capcana LIDC:** diagnosticul confirmat există doar pentru puține cazuri. Cu restul învățăm **opinia radiologilor despre suspiciune**, nu „cancer / nu e cancer”.

## 5. Legătura cu Expozom

**Pasul 1, acum:** două module separate, aceeași misiune. Spunem deschis asta.

**Pasul 2, cu spital partener:** pentru pacienți cu consimțământ, adăugăm expunerea din zona de domiciliu (PM2.5, radon unde există) lângă imagine, fumat și vârstă. Întrebarea: **expunerea aduce informație în plus față de fumat și vârstă?** Dacă nu, publicăm și asta.

**Ce nu facem:** corelații între decesele prin tumori și poluare pe 42 de județe, prezentate ca dovadă. Vârsta, fumatul și accesul la diagnostic pot explica diferențele.

## 6. Limite

- MedGemma [nu e de nivel clinic](https://developers.google.com/health-ai-developer-foundations/medgemma) și cere adaptare și validare.
- [Politica Google](https://developers.google.com/health-ai-developer-foundations/prohibited-use-policy) interzice afirmațiile înșelătoare despre capabilități medicale și practica medicală neautorizată.
- Aplicația pentru cetățeni **nu primește** radiografii și nu caută tumori. Modulul e pentru cercetare, cu medic.
- Imaginile pacienților nu ajung în repo și nici în servicii externe fără bază legală.

## 7. Pe scenă, 15 secunde

> „Cercetarea merge mai departe, alături de un doctorand în ML medical. Primul nostru experiment, pe 310 noduli pulmonari de test, separă suspiciunea mare de cea mică cu AUC 0,90; o regresie simplă ajunge la 0,86. E cercetare, nu diagnostic. Expozom vede ce te înconjoară. Cercetarea întreabă ce lasă în urmă.”

**Dacă întreabă „ce rezultate aveți?”:** „Pe 310 noduli pulmonari de test, AUC 0,90; o regresie simplă ajunge la 0,86. Etichetele sunt suspiciunea radiologilor, nu diagnostice, și nu avem încă test extern.”
