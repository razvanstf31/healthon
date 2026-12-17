# Ce facem: planul pe scurt

Actualizat 17.12.2026. Dacă alt document spune altceva despre finalul pitch-ului, contează acesta.

## Ideea

**Testul biberonului:** în localitățile fără apă distribuită raportată, familia fiecărui nou-născut primește gratuit un test de nitrați pentru apa din care îi face laptele. Rezultatul completează harta.

> „La naștere, statul verifică sângele bebelușului. Noi cerem să verifice și apa din biberon.”

De ce ea: e o cerere pe care juriul o ține minte, pornește de la datele noastre (12.323 de nașteri în 2025, în 527 de localități) și fiecare test umple un loc gol de pe hartă.

## Demo-ul, în patru pași

1. **Un jurat spune o localitate.** Apare fișa ei, din `demo/fise.json` (3.181 de localități).
2. **Vede ce știm și ce nu știm.** „Necunoscut” e parte din poveste, nu o eroare.
3. **Testăm o probă de apă** cu o bandă de nitrați, iar punctul apare pe hartă ca „test rapid”.
4. **Cererea:** un județ, șase luni, testul biberonului.

**Cifra personală, pentru orașe:** „Aerul din București costă, în medie, circa 19 luni de viață, dacă îl respiri așa toată viața.” Toate cele 42 de orașe sunt în `demo/luni_aer.json`.

Dacă suntem comparați cu echipa care calculează vârsta organelor: *„Ei îți spun ce vârstă au organele tale. Noi îți arătăm la ce ești expus și ce poți schimba.”*

## Cine ce face

**Matei, pitch**
- [ ] Învață discursul nou din `PITCH.md`, secțiunea 4.
- [ ] Face rost de benzi de nitrați și de o probă dintr-o fântână reală, cu acordul proprietarului. Notează localitatea și data.
- [ ] Filmează testul dinainte, ca rezervă.

**Rareș, interfață** (în ordinea asta; ne putem opri după oricare)
- [ ] Căutare de localitate în `LocMeu.tsx`, cu `demo/cauta.js` și `demo/fise.json`.
- [ ] Rândul cu lunile, doar la cele 42 de orașe: „circa 19 luni, în medie” + „Ce înseamnă?”.
- [ ] Punctul „test rapid” pe hartă, cu altă formă decât stațiile oficiale. Merge și pregătit dinainte, dacă spunem asta.

**Mario, modele**
- [ ] Niciun model nou pentru idee. Termină evaluările din `ANTRENARE.md`.
- [ ] Verifică `scripts/baselines/luni_aer.py`, ca la celelalte cifre.

**Razvan, date**
- [ ] Acordul doctorandului, înainte de pitch. Fără acord, scoatem fraza.
- [ ] Copiază RASFF complet pe stick, când se termină descărcarea.

## Pilotul pe care îl cerem (propunere)

- **Unde:** Suceava e prima opțiune. Are cele mai multe nașteri în localități fără apă raportată (1.995 în 2025, în 47 de localități) și 16 dintre ele nu au nicio stație la 10 km. Alternativă: Botoșani (749 de nașteri, 29 de localități), unde în 7 dintre ele cea mai apropiată stație trece de 50 mg/l.
- **Cât:** șase luni, adică circa 1.000 de nou-născuți în Suceava. Nu toți beau apă din fântână; asta aflăm la înscriere.
- **Cum:** medicul de familie sau maternitatea oferă testul → familia ia proba → **laboratorul o analizează** → familia primește rezultatul și ce are de făcut → harta primește doar localitatea.
- **Ce măsurăm:** câte familii acceptă, câte probe trec de 50 mg/l și dacă modelul le găsește mai bine decât regula „stația cea mai apropiată”. Dacă nu, ne oprim și publicăm.
- **De stabilit cu DSP:** costul pe probă, cine plătește, acordul familiei. Nu avem încă un preț, deci nu spunem unul.

## Reguli care nu se negociază

1. **O bandă bună nu înseamnă apă bună.** Într-un [studiu pe 102 locuințe](https://www.pubmed.gov/17410115/), laboratorul a găsit mai mulți nitrați decât banda în 81% dintre probele cu nitrați. Deci banda poate da „ridicat” sau „necunoscut, trimite la laborator”, niciodată „scăzut”.
2. **Atenție la unitate.** Unele benzi arată azotul din nitrați (NO₃-N), nu nitrații. Limita de 50 mg/l nitrați înseamnă circa 11 mg/l NO₃-N. Citiți cutia înainte.
3. **Testul vede doar nitrații**, nu și bacteriile. Nu spunem niciodată „apa e sigură”.
4. **Nu bem apa pe scenă** și nu spunem numele proprietarului.
5. **Lunile sunt o medie pe populație**, pentru expunere pe toată viața. Nu spunem nimănui „tu pierzi 19 luni”.
6. Pe hartă și în repo nu ajung nume sau adrese. Localitățile mici au puține nașteri, deci publicăm rezultatul doar când nu se poate ghici familia.

## Ce nu spunem

- **„Al 20-lea test.”** Sursele dau numere diferite pentru screeningul neonatal extins: [18 biomarkeri](https://www.digi24.ro/stiri/ministrul-sanatatii-de-anul-viitor-nou-nascutii-vor-fi-testati-in-maternitate-pentru-18-biomarkeri-in-loc-de-trei-3510817) sau [22 de boli](https://observatornews.ro/sanatate/nounascutii-din-romania-vor-fi-testati-pentru-22-de-boli-rare-cum-se-schimba-screeningul-neonatal-648928.html).
- **„Primul program din lume.”** [Un district din SUA](https://bfhd.wa.gov/programs_services/water_health___lab_services/alternative_drinking_water_program) oferă teste gratuite unor familii cu fântână. În România nu am găsit unul, dar am căutat puțin.
- **„12.323 de copii beau apă cu nitrați.”** Știm doar unde s-au născut și că INS nu raportează apă distribuită acolo.

## De unde vin lunile

[AQLI, Universitatea din Chicago](https://aqli.epic.uchicago.edu/about/methodology): 0,98 ani la fiecare 10 µg/m³ PM2.5 peste ghidul OMS de 5. Formula: `(PM2.5 − 5) × 0,098 × 12`. Aerul e media pe 2025 din Open-Meteo/CAMS, deci modelat. Coeficientul vine din studii făcute în China. Calculul pe orașe e al nostru, nu al AQLI. Pagina lor de metodologie scrie „la fiecare microgram”, dar [raportul din 2021](https://aqli.epic.uchicago.edu/wp-content/uploads/2021/08/AQLI_2021-Report.EnglishGlobal.pdf?stream=top) dă 10 µg/m³.

## Lăsate pe mai târziu

Comparația „dacă te muți”, alte modele, alte straturi. Le pomenim doar dacă suntem întrebați.
