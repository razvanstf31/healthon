import type { Person } from "./household.ts";
import type { Household, Place } from "./types.ts";

/**
 * Familia din prima deschidere: locul și apa casei, apoi fiecare om. Un membru e mic și se poate pune întreg într-un link
 * (`encodeMember`), deci câmpurile lipsesc când nu spun nimic: fără `false`, fără liste goale.
 */
export type Water = "robinet" | "fantana" | "imbuteliata" | "filtrata" | "izvor";
export type Allergen = "polen" | "lapte" | "oua" | "gluten" | "arahide" | "nuci" | "soia";

export type Member = {
  nume?: string;
  /** Vârsta în luni: un bebeluș de 4 luni și un adult de 33 de ani au aceeași unitate. Lipsă = nu știm. */
  luni?: number;
  /** Bebeluș cu vârsta nespusă, venit din versiunea veche („Un bebeluș”). Dispare când se scrie vârsta. */
  sub1?: true;
  sarcina?: true;
  alergii?: Allergen[];
  astm?: true;
  inima?: true;
  /** Doar când diferă de ale casei. */
  loc?: Place;
  apa?: Water[];
};

export type Family = { loc: Place | null; apa: Water[]; membri: Member[] };

export const FAMILY_KEY = "expozom.familie";

export const WATERS: { id: Water; label: string }[] = [
  { id: "robinet", label: "De la robinet" },
  { id: "fantana", label: "Din fântână" },
  { id: "imbuteliata", label: "Îmbuteliată" },
  { id: "filtrata", label: "Filtrată" },
  { id: "izvor", label: "De la izvor sau cișmea" },
];

export const ALLERGENS: { id: Allergen; label: string }[] = [
  { id: "polen", label: "Polen" },
  { id: "lapte", label: "Lapte" },
  { id: "oua", label: "Ouă" },
  { id: "gluten", label: "Gluten" },
  { id: "arahide", label: "Arahide" },
  { id: "nuci", label: "Nuci" },
  { id: "soia", label: "Soia" },
];

const ALLERGEN_IDS = new Set<string>(ALLERGENS.map((a) => a.id));
const MAX_NAME = 40;
const MAX_MONTHS = 120 * 12;

/** Sarcina se întreabă doar unde are sens: vârstă nespusă sau între 12 și 55 de ani. */
export const canBePregnant = (m: Member) => !m.sub1 && (m.luni === undefined || (m.luni >= 12 * 12 && m.luni <= 55 * 12));

/** Sub un an. Vârsta nespusă nu e „bebeluș”. */
export const isBaby = (m: Member) => m.sub1 === true || (m.luni !== undefined && m.luni < 12);

const sameSet = <T>(a: T[], b: T[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Forma curată a unui membru: fără câmpuri goale, fără sarcină unde nu are sens, fără loc/apă egale cu ale casei. */
export function cleanMember(m: Member, house?: Pick<Family, "loc" | "apa">): Member {
  const out: Member = {};
  const nume = m.nume?.trim().slice(0, MAX_NAME);
  if (nume) out.nume = nume;
  if (m.luni !== undefined && Number.isFinite(m.luni)) out.luni = Math.min(MAX_MONTHS, Math.max(0, Math.round(m.luni)));
  else if (m.sub1) out.sub1 = true;
  if (m.sarcina && canBePregnant(out)) out.sarcina = true;
  const alergii = ALLERGENS.map((a) => a.id).filter((id) => m.alergii?.includes(id));
  if (alergii.length) out.alergii = alergii;
  if (m.astm) out.astm = true;
  if (m.inima) out.inima = true;
  if (m.loc && m.loc.id !== house?.loc?.id) out.loc = m.loc;
  if (m.apa && !(house && sameSet(m.apa, house.apa))) out.apa = WATERS.map((w) => w.id).filter((id) => m.apa!.includes(id));
  return out;
}

/** „1 an”, „2 ani”, „29 de ani”, „4 luni”, „1 lună”; în română „de” vine de la 20 în sus. */
export function ageText(m: Member): string | null {
  if (m.luni === undefined) return m.sub1 ? "sub un an" : null;
  const [n, one, many] = m.luni < 24 ? [m.luni, "lună", "luni"] : [Math.floor(m.luni / 12), "an", "ani"];
  if (n === 1) return `1 ${one}`;
  return `${n} ${n % 100 === 0 || n % 100 >= 20 ? "de " : ""}${many}`;
}

/** Rândul de sub nume, în lista familiei: „33 de ani, astm, alergie la arahide, în București”. */
export function memberDetails(m: Member): string {
  const alergii = ALLERGENS.filter((a) => m.alergii?.includes(a.id)).map((a) => a.label.toLowerCase());
  return [
    ageText(m),
    m.sarcina ? "însărcinată" : "",
    m.astm ? "astm" : "",
    m.inima ? "boli de inimă" : "",
    alergii.length ? `alergie la ${list(alergii)}` : "",
    m.loc ? `în ${m.loc.name}` : "",
    m.apa ? `apă ${list(m.apa.map((w) => WATER_SHORT[w]))}` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** Numele, sau „Persoana 2”: numele e opțional. */
export const memberName = (m: Member, i: number) => m.nume ?? `Persoana ${i + 1}`;

/** Locul și apa care contează pentru un om: ale lui, altfel ale casei. */
export function resolveMember(f: Family, i: number): Member {
  const m = f.membri[i];
  const loc = m.loc ?? f.loc ?? undefined;
  const apa = m.apa ?? f.apa;
  return { ...m, ...(loc ? { loc } : {}), ...(apa.length ? { apa } : {}) };
}

// ——— Citire sigură: în localStorage și în link poate fi orice. ———

function readPlace(x: unknown): Place | undefined {
  const p = x as Partial<Place> | null;
  const c = p?.center;
  if (typeof p?.id !== "string" || typeof p.name !== "string" || !Array.isArray(c) || c.length !== 2 || !c.every((n) => typeof n === "number" && Number.isFinite(n))) return undefined;
  return { id: p.id, name: p.name, county: typeof p.county === "string" ? p.county : "", center: [c[0], c[1]], zoom: typeof p.zoom === "number" && Number.isFinite(p.zoom) ? p.zoom : 10 };
}

const readWater = (x: unknown): Water[] => (Array.isArray(x) ? WATERS.map((w) => w.id).filter((id) => x.includes(id)) : []);

export function readMember(x: unknown): Member | null {
  if (!x || typeof x !== "object") return null;
  const v = x as Record<string, unknown>;
  return cleanMember({
    nume: typeof v.nume === "string" ? v.nume : undefined,
    luni: typeof v.luni === "number" ? v.luni : undefined,
    sub1: v.sub1 === true || undefined,
    sarcina: v.sarcina === true || undefined,
    alergii: Array.isArray(v.alergii) ? v.alergii.filter((a): a is Allergen => ALLERGEN_IDS.has(a)) : undefined,
    astm: v.astm === true || undefined,
    inima: v.inima === true || undefined,
    loc: readPlace(v.loc),
    apa: Array.isArray(v.apa) ? readWater(v.apa) : undefined,
  });
}

export function readFamily(x: unknown): Family | null {
  if (!x || typeof x !== "object") return null;
  const v = x as Record<string, unknown>;
  if (!Array.isArray(v.membri)) return null;
  const loc = readPlace(v.loc) ?? null;
  const apa = readWater(v.apa);
  const membri = v.membri.map(readMember).filter((m): m is Member => m !== null).map((m) => cleanMember(m, { loc, apa }));
  return { loc, apa, membri };
}

/**
 * Migrarea din ce ține „Locul meu” acum (`expozom.loc`: fântână da/nu și „Cine e acasă?”). Fiecare om bifat devine un
 * membru fără nume; „De la rețea” devine „De la robinet”. Nimic nu se pierde, nimic nu se inventează.
 */
export function fromLegacy(place: Place | null, h: Household, people: Person[]): Family {
  const membri: Member[] = people.map((p) => (p === "bebelus" ? { sub1: true } : p === "gravida" ? { sarcina: true } : { astm: true }));
  return { loc: place, apa: h.fantana === true ? ["fantana"] : h.fantana === false ? ["robinet"] : [], membri };
}

/**
 * Drumul invers, pentru fișa de azi, care știe doar de fântână și de „cineva sensibil”. Fântâna contează și când o bea doar
 * un om din casă. `before` păstrează un răspuns vechi pe care familia nu-l poate spune (de exemplu „Da” fără nume).
 */
export function toLegacy(f: Family, before: Household = { fantana: null, vulnerabil: null }): { household: Household; people: Person[] } {
  const sources = [f.apa, ...f.membri.map((m) => m.apa ?? [])];
  const anyWater = sources.some((s) => s.length > 0);
  const people: Person[] = [];
  if (f.membri.some(isBaby)) people.push("bebelus");
  if (f.membri.some((m) => m.sarcina)) people.push("gravida");
  if (f.membri.some((m) => m.astm)) people.push("astm");
  return {
    household: {
      fantana: anyWater ? sources.some((s) => s.includes("fantana")) : before.fantana,
      vulnerabil: people.length ? true : f.membri.length ? false : before.vulnerabil,
    },
    people,
  };
}

const WATER_SHORT: Record<Water, string> = { robinet: "de la robinet", fantana: "din fântână", imbuteliata: "îmbuteliată", filtrata: "filtrată", izvor: "de la izvor" };

/** „a”, „a și b”, „a, b și c”. */
const list = (w: string[]) => (w.length < 2 ? (w[0] ?? "") : `${w.slice(0, -1).join(", ")} și ${w[w.length - 1]}`);

/** Rândul de sub cale, care crește cu fiecare răspuns: „Stoenești, Olt, apă din fântână, 3 persoane”. */
export function familySummary(f: Family): string {
  const parts = [f.loc?.name, f.apa.length ? `apă ${list(f.apa.map((w) => WATER_SHORT[w]))}` : "", f.membri.length ? people(f.membri.length) : ""];
  return parts.filter(Boolean).join(", ");
}

const people = (n: number) => (n === 1 ? "o persoană" : `${n} ${n % 100 === 0 || n % 100 >= 20 ? "de " : ""}persoane`);

/** Bifarea unei ape, în ordinea fixă a listei: aceeași pe prima deschidere, în profil și pe „Locul meu”. */
export const toggleWater = (list: Water[], id: Water): Water[] => WATERS.map((w) => w.id).filter((w) => (w === id ? !list.includes(id) : list.includes(w)));

/** Familia văzută de pe locul casei: doar cine locuiește acolo, fiecare cu apa lui. Astmul cuiva din alt oraș nu schimbă sfatul de aici. */
export function atHome(f: Family): Family {
  const membri = f.membri.map((_, i) => resolveMember(f, i)).filter((m) => !m.loc || m.loc.id === f.loc?.id);
  return { ...f, membri };
}

/** Rândul de pe „Locul meu”: „Stoenești, Olt, apă din fântână, cu bebeluș”; fără cineva sensibil, câte persoane stau acolo. */
export function homeSummary(f: Family): string {
  const home = atHome(f).membri;
  const who = [home.some(isBaby) && "bebeluș", home.some((m) => m.sarcina) && "gravidă", home.some((m) => m.astm) && "astmatic"].filter((w): w is string => !!w);
  const tail = who.length ? `cu ${list(who)}` : home.length ? people(home.length) : "";
  return [familySummary({ ...f, membri: [] }), tail].filter(Boolean).join(", ");
}

// ——— Linkul unui membru (/membru#p=…): JSON în base64url, UTF-8, ca să treacă și diacriticele. ———

export function encodeMember(m: Member): string {
  const bytes = new TextEncoder().encode(JSON.stringify(cleanMember(m)));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeMember(s: string): Member | null {
  try {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return readMember(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch {
    return null;
  }
}

/**
 * Familia demonstrației (persoane inventate): Maria, 29 de ani, și Luca, 4 luni, la Stoenești, cu fântână; Andrei,
 * 33 de ani, în București, cu astm și alergie la arahide. Apa lui Andrei nu e dată, deci rămâne a casei.
 */
export function demoFamily(places: Place[]): Family {
  const at = (id: string) => places.find((p) => p.id === id) ?? null;
  const bucuresti = at("bucuresti");
  return {
    loc: at("stoenesti"),
    apa: ["fantana"],
    membri: [{ nume: "Maria", luni: 29 * 12 }, { nume: "Luca", luni: 4 }, { nume: "Andrei", luni: 33 * 12, astm: true, alergii: ["arahide"], ...(bucuresti ? { loc: bucuresti } : {}) }],
  };
}

/** Ce scrie omul în câmpul de vârstă, în luni. `undefined` = gol; `null` = nu e o vârstă (litere, peste 120 de ani). */
export function parseAge(text: string, unit: "ani" | "luni"): number | undefined | null {
  const t = text.trim();
  if (!t) return undefined;
  if (!/^\d{1,4}$/.test(t)) return null;
  const months = unit === "ani" ? Number(t) * 12 : Number(t);
  return months <= MAX_MONTHS ? months : null;
}
