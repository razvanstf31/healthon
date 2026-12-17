/** Contractul comun al aplicației. Același card pentru apă, aer și mâncare (docs/INTERFATA.md §1). */

/** Nivelul se arată mereu prin cuvânt + formă + culoare. „necunoscut” nu e niciodată „fără risc”. */
export type Level = "ridicat" | "moderat" | "scazut" | "necunoscut";

/** Gradul de certitudine al fiecărei valori: ce e al nostru față de Yuka, IQAir etc. (§3). */
export type Certainty = "măsurat" | "estimat" | "modelat";

/** Un card, trei răspunsuri: ce e, de ce, ce fac. */
export type Verdict = {
  level: Level;
  /** Ce e. Scurt, se citește de la un braț distanță: „Apa: risc ridicat”. */
  title: string;
  /** Ce fac. O propoziție, la imperativ: „Nu o folosi pentru bebeluș până nu o testezi.” */
  action: string;
  /** O precizare care previne o greșeală: „Fierberea nu scoate nitrații.” */
  note?: string;
  /** De ce. O frază simplă, fără cifre tehnice. */
  why: string;
  certainty?: Certainty;
};

/** Un rând din fișa de expunere a unui loc. */
export type Exposure = Verdict & {
  id: "apa" | "aer" | "radon" | "mediu";
  /** Eticheta rândului: „Apă”, „Aer”, „Radon”. */
  label: string;
  source: string;
  /** Data valorii, ISO sau text scurt („acum 10 min”). */
  asOf: string;
  /** Valoare demonstrativă, nu ieșirea unui model sau a unei măsurători. Se spune în „Surse”. */
  demo?: boolean;
};

export type Place = {
  id: string;
  name: string;
  county: string;
  /** [lng, lat] */
  center: [number, number];
  zoom: number;
};

/** Cele două întrebări de după primul rezultat (§5). Răspunsul schimbă pe loc sfatul. */
export type Household = {
  fantana: boolean | null;
  /** Bebeluș, gravidă sau astmatic în casă. */
  vulnerabil: boolean | null;
};
