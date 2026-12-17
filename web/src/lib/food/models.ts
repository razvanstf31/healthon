import type { NovaEstimate, RecallAlert } from "./types.ts";

/**
 * Locurile unde se prind modelele ML. Cât întorc `null`, interfața nu spune nimic: nu inventăm.
 * Se cheamă din `app/api/produs/[cod]/route.ts`.
 */

/** M6: LightGBM pe valorile `*_100g` → grupa NOVA (docs/ML.md §2, §8; scripts/baselines/nova.py). Greșește 18% din non-NOVA-4, deci e mereu „estimat”. */
export async function estimateNova(nutrients: Record<string, number>): Promise<NovaEstimate | null> {
  void nutrients;
  return null;
}

/** Potrivirea produs ↔ alertă RASFF/ANSVSA (bge-m3, docs/ML.md §6). `match: "exact"` doar dacă brandul ȘI lotul coincid. */
export async function matchAlerts(product: { code: string; name: string; brand?: string; lot?: string }): Promise<RecallAlert[] | null> {
  void product;
  return null;
}
