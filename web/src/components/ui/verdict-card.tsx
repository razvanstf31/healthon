import type { ReactNode } from "react";
import { LEVELS } from "@/lib/levels";
import type { Verdict } from "@/lib/types";
import { LevelShape } from "./level";

/**
 * Cardul unic al aplicației: ce e, de ce, ce fac (docs/INTERFATA.md §1). Același pentru apă, aer și mâncare.
 * `cta` e singurul buton principal al ecranului; `children` primește rândurile de dedesubt.
 * Culoarea nivelului apare doar pe formă și pe titlu; cardul rămâne alb, fără bordură și fără umbră.
 */
export function VerdictCard({ verdict, cta, children }: { verdict: Verdict; cta?: ReactNode; children?: ReactNode }) {
  return (
    <section className="verdict-in rounded-card bg-panel p-5" aria-live="polite">
      <h2 className={`flex items-start gap-2.5 text-[22px] font-bold leading-[1.22] ${LEVELS[verdict.level].text}`}>
        <span className="mt-[1px] shrink-0">
          <LevelShape level={verdict.level} size={26} />
        </span>
        {verdict.title}
      </h2>
      <p className="mt-3 text-xl font-semibold leading-[1.3]">{verdict.action}</p>
      {verdict.note ? <p className="mt-1.5 text-fg-muted">{verdict.note}</p> : null}
      {cta ? <div className="mt-5">{cta}</div> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}

/** Scheletul cardului, la încărcare (§7). */
export function VerdictSkeleton() {
  return (
    <div className="rounded-card bg-panel p-5" aria-busy="true" aria-label="Se încarcă">
      <div className="skeleton h-7 w-2/3" />
      <div className="skeleton mt-4 h-6 w-full" />
      <div className="skeleton mt-2 h-6 w-4/5" />
      <div className="skeleton mt-5 h-[52px] w-full !rounded-full" />
    </div>
  );
}

/** Butonul principal (unul singur pe ecran) e singura capsulă; cel secundar e text, fără fundal (Figma › Buton). */
export const BTN_PRIMARY =
  "inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[17px] font-semibold text-primary-fg transition-colors duration-100 active:bg-primary-hover disabled:opacity-50";
export const BTN_SECONDARY =
  "inline-flex min-h-touch items-center justify-center gap-2 rounded-control px-3 text-[17px] font-semibold text-primary transition-colors duration-100 active:bg-tint-soft";
