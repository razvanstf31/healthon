# Noduli pulmonari: primul model antrenat local

## Ce am făcut
Am antrenat un ResNet-18 3D (torchvision `r3d_18`, 1 canal, medie simplă în loc de AdaptiveAvgPool3d) pe NoduleMNIST3D (CC BY 4.0): 1.158 / 165 / 310 noduli pentru antrenare / validare / test, volume 64x64x64 redimensionate la 28x28x28. Etichetă binară: suspiciune de malignitate 4-5 față de 1-2, dată de radiologi. Pierdere ponderată pentru dezechilibru, flip-uri, rotații de 90 de grade și shift mic, early stopping pe AUC de validare, seed fix. Ansamblu din 2 seed-uri (12 epoci fiecare), 17 minute pe MacBook M2 Pro (MPS). Pragul de decizie a fost ales pe validare (specificitate 0,90). Setul de test a fost atins o singură dată, la final. Reperul simplu: regresie logistică pe 9 trăsături brute (intensitate medie și abatere, volum peste 3 praguri, centru, percentila 95).

## Rezultate (test, 310 noduli)
| | ResNet-18 3D (al nostru) | Regresie logistică, trăsături brute | Publicat, ResNet-18 3D 28^3 |
|---|---|---|---|
| AUC | 0,896 (IC 95%: 0,853-0,936) | 0,862 (IC 95%: 0,800-0,918) | 0,863 |
| Acuratețe | 0,852 | 0,832 | 0,844 |
| Sensibilitate (prag la specificitate 0,90 pe validare) | 0,688 | 0,766 | n/a |
| Specificitate pe test | 0,894 | 0,850 | n/a |
| Brier | 0,107 | 0,141 | n/a |
| Matrice (TN/FP/FN/TP) | 220/26/20/44 | 209/37/15/49 | n/a |

Reper publicat: arxiv.org/abs/2403.19612. Setup diferit, comparația e orientativă. Intervalele se suprapun mult: față de reperul simplu, rețeaua aduce un plus mic (AUC +0,03) și nesigur, iar sensibilitatea la prag fix e chiar mai mică. Mare parte din semnal vine din trăsături banale, precum dimensiunea și densitatea nodulului.

## Limite
- Etichetele sunt opinia radiologilor despre suspiciune, nu diagnostic confirmat.
- Documentația oficială nu spune că împărțirea e pe pacient; nu putem exclude scurgeri între train și test, ceea ce poate umfla cifrele. Am căutat duplicate: niciun nodul de test nu e aproape identic cu unul din antrenare (asemănare maximă 0,965, niciuna peste 0,97). Asta nu exclude noduli diferiți de la același pacient.
- Fără test extern (alt spital sau alt aparat).
- Doar 310 noduli în test, 64 pozitivi: intervalele sunt largi. Doar 2 seed-uri, fără optimizare de hiperparametri.
- Rezoluție redusă la 28^3, imagini de cercetare, nu clinice.

## Pe scenă
Permis:
1. „Am antrenat local un model de 3D pe 1.158 de noduli; pe 310 noduli de test, separă suspiciunea mare de cea mică cu AUC 0,90, dar o regresie simplă ajunge la 0,86."
2. „Este un experiment de cercetare pe date publice, care arată ce se poate măsura, nu un instrument de diagnostic."

NU se spune: că detectează cancerul, că e gata pentru spital sau pentru pacienți, că bate medicii sau că e validat clinic. Nu se spune nici că rețeaua e clar mai bună decât reperul simplu.
