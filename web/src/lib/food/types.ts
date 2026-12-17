import type { Verdict } from "../types.ts";

type NutrientLevel = "low" | "moderate" | "high";

/** Câmpurile cerute de la Open Food Facts (API v2, `fields=`). Orice câmp poate lipsi. */
export type OffProduct = {
  code?: string;
  product_name?: string;
  product_name_ro?: string;
  brands?: string;
  quantity?: string;
  nova_group?: number;
  nutrient_levels?: Partial<Record<"fat" | "saturated-fat" | "sugars" | "salt", NutrientLevel>>;
  /** Există doar dacă ingredientele au fost analizate; 0 înseamnă „fără aditivi”. */
  additives_n?: number;
  additives_tags?: string[];
  nutriments?: Record<string, number | string | undefined>;
  nutriscore_grade?: string;
  image_front_small_url?: string;
  last_modified_t?: number;
};

/** Verdictul comun plus rândurile „−”, „+” și neutre (docs/INTERFATA.md §4, „Ce mănânc”). */
export type Judgement = { verdict: Verdict; minuses: string[]; pluses: string[]; neutral: string[] };

/** „Mai bune de pe același raft”. */
export type BetterOption = { code: string; name: string; brand?: string; nutriscore?: string };

/** Ieșirea modelului M6. Mereu „estimat”: nu vine de pe etichetă. */
export type NovaEstimate = { group: 1 | 2 | 3 | 4; certainty: "estimat" };

/** O alertă RASFF/ANSVSA legată de produs. „exact” doar când brandul ȘI lotul coincid; altfel „similar”. */
export type RecallAlert = { match: "exact" | "similar"; title: string; source: "RASFF" | "ANSVSA"; date: string; url?: string };

export type ProductSummary = {
  code: string;
  name: string;
  brand?: string;
  quantity?: string;
  imageUrl?: string;
  /** De unde vin datele, cu licența: „Open Food Facts (ODbL), …”. */
  source: string;
  /** Data ultimei modificări în Open Food Facts, AAAA-LL-ZZ. */
  updated?: string;
  /** `null` cât timp modelul nu e conectat: interfața nu spune nimic. */
  novaEstimate: NovaEstimate | null;
  alerts: RecallAlert[] | null;
};

/** Răspunsul rutei `/api/produs/[cod]`. */
export type ProductResult =
  | ({ status: "found"; better: BetterOption[] } & ProductSummary & Judgement)
  | ({ status: "no_data"; title: string; message: string; button: string } & ProductSummary)
  | { status: "not_found"; code: string }
  | { status: "error"; code?: string; message: string };
