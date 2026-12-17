/** De unde vin datele și sub ce licență (plan D5). O singură listă, citită de foaia „Surse” a oricărui ecran. */
export type DataSource = { name: string; what: string; licence: string; url: string };

export const SOURCES: DataSource[] = [
  { name: "ANAR", what: "Apa: stațiile de monitorizare de pe hartă.", licence: "CC BY 4.0", url: "https://rowater.ro/" },
  { name: "Sensor.Community", what: "Aerul: senzorii cetățenilor de pe hartă.", licence: "ODbL", url: "https://sensor.community/" },
  { name: "Open-Meteo", what: "Aerul în locul în care ești acum.", licence: "CC BY 4.0", url: "https://open-meteo.com/" },
  { name: "Open Food Facts", what: "Produsele scanate: etichete și valori nutriționale.", licence: "ODbL", url: "https://world.openfoodfacts.org/" },
  { name: "OpenStreetMap", what: "Harta, prin OpenFreeMap. © contribuitorii OpenStreetMap.", licence: "ODbL", url: "https://www.openstreetmap.org/copyright" },
];
