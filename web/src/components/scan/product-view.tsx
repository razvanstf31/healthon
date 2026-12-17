"use client";

import { ArrowClockwiseIcon, ArrowLeftIcon, CaretRightIcon, WarningIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LevelShape } from "@/components/ui/level";
import { Mascot } from "@/components/ui/mascot";
import { Sheet } from "@/components/ui/sheet";
import { SourcesList } from "@/components/ui/sources-list";
import { BTN_PRIMARY, VerdictCard } from "@/components/ui/verdict-card";
import { NO_DATA } from "@/lib/food/demo";
import type { BetterOption, ProductResult, ProductSummary } from "@/lib/food/types";
import { LabelPhoto } from "./label-photo";

const NOVA_WORDS = { 1: "neprocesat sau puțin procesat", 2: "ingredient de bucătărie", 3: "procesat", 4: "ultraprocesat" } as const;
const TEXT_BUTTON = "inline-flex min-h-touch items-center font-semibold text-primary transition-opacity duration-100 active:opacity-60";

/** „3 martie 2026”, din AAAA-LL-ZZ sau ISO. */
export function formatDay(isoDate: string, month: "long" | "short" = "long"): string {
  const date = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00Z` : isoDate);
  return date.toLocaleDateString("ro-RO", { day: "numeric", month, year: month === "long" ? "numeric" : undefined });
}

/** Ecranul după scanare (Figma 6 și 7): verdict, „Nu avem date” sau eroare. Întoarcerea la cameră e linkul de sus. */
export function ProductView({
  result,
  onScanAgain,
  onRetry,
  onOpen,
}: {
  result: ProductResult;
  onScanAgain: () => void;
  onRetry: () => void;
  onOpen: (code: string) => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => titleRef.current?.focus(), [result]);

  const title = (text: string) => (
    <h1 ref={titleRef} tabIndex={-1} className="text-[28px] font-bold leading-tight focus:outline-none">
      {text}
    </h1>
  );
  const back = (
    <button type="button" onClick={onScanAgain} className="-ml-0.5 mb-2 inline-flex min-h-touch items-center gap-1.5 font-semibold text-primary transition-opacity duration-100 active:opacity-60">
      <ArrowLeftIcon size={20} weight="bold" aria-hidden />
      Scanează altul
    </button>
  );

  if (result.status === "error")
    return (
      <article>
        {back}
        {title("Nu am putut verifica produsul")}
        <p className="mt-3">{result.message}</p>
        {result.code ? (
          <button type="button" onClick={onRetry} className={`${BTN_PRIMARY} mt-6`}>
            <ArrowClockwiseIcon size={22} weight="bold" aria-hidden />
            Încearcă din nou
          </button>
        ) : null}
      </article>
    );

  if (result.status === "found")
    return (
      <article>
        {back}
        <Header product={result}>{title(result.name)}</Header>
        <ModelNotes product={result} />
        <div className="mt-5">
          {/* Minusurile și plusurile stau în același card cu verdictul: sunt „de ce”-ul lui. */}
          <VerdictCard verdict={result.verdict}>
            {result.verdict.why ? <p className="text-fg-muted">{result.verdict.why}</p> : null}
            <ul className={`-mx-5 -mb-2 ${result.verdict.why ? "mt-3" : ""}`}>
              <Facts sign="−" tone="text-danger" label="Minus" items={result.minuses} />
              <Facts sign="+" tone="text-ok" label="Plus" items={result.pluses} />
              <Facts items={result.neutral} />
            </ul>
          </VerdictCard>
        </div>
        <Better options={result.better} onOpen={onOpen} />
        <Source product={result} certainty={result.verdict.certainty} />
      </article>
    );

  // „Nu avem date” e ecran principal, nu eroare: 75% din produsele românești din Open Food Facts (docs/INTERFATA.md §4).
  const texts = result.status === "no_data" ? result : NO_DATA;
  return (
    <article>
      {back}
      {result.status === "no_data" ? (
        <Header product={result}>{title(result.name)}</Header>
      ) : (
        <>
          {title(`Codul ${result.code}`)}
          <p className="mt-1 text-fg-muted">Produsul nu e încă în Open Food Facts.</p>
        </>
      )}
      {result.status === "no_data" ? <ModelNotes product={result} /> : null}
      <Mascot pose="nu-stiu" size={96} className="mt-6" />
      {/* Blocul hașurat stă direct pe pagină, fără card (Figma 7). */}
      <section className="verdict-in mt-4" aria-live="polite">
        <h2 className="flex items-center gap-2.5 text-[22px] font-bold leading-tight text-unknown">
          <LevelShape level="necunoscut" size={26} />
          {texts.title}
        </h2>
        <p className="mt-2">{texts.message}</p>
        <p className="mt-1.5 text-fg-muted">Asta nu înseamnă că e bun sau rău: lipsesc datele.</p>
        <div className="mt-6">
          <LabelPhoto label={texts.button} />
        </div>
      </section>
      {result.status === "no_data" ? <Source product={result} /> : null}
    </article>
  );
}

function Header({ product, children }: { product: ProductSummary; children: ReactNode }) {
  const subtitle = [product.brand, product.quantity].filter(Boolean).join(", ");
  return (
    <header className="flex items-start gap-4">
      <div className="min-w-0 flex-1">
        {children}
        {subtitle ? <p className="mt-1 text-fg-muted">{subtitle}</p> : null}
      </div>
      {/* Poza ajută la „e chiar produsul meu?”; numele e deja în titlu, deci alt gol. */}
      {product.imageUrl ? <img src={product.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-control bg-panel object-contain p-1" /> : null}
    </header>
  );
}

/** Rândurile din cardul verdictului, despărțite de un fir. Semnul e text (citit ca „Minus”/„Plus”), nu doar culoare. */
function Facts({ sign, tone, label, items }: { sign?: string; tone?: string; label?: string; items: string[] }) {
  return items.map((item) => (
    // Semnul stă pe primul rând al textului, nu la mijlocul a două; unitatea nu rămâne singură pe rând („100 g”).
    <li key={item} className="ml-5 flex min-h-[56px] items-center gap-3 border-t border-line py-3 pr-5 tabular-nums">
      <span aria-hidden className={`w-4 shrink-0 self-start text-center text-xl font-bold leading-[1.35] ${tone ?? ""}`}>
        {sign}
      </span>
      <span className="min-w-0 flex-1 leading-[1.35]">
        {label ? <span className="sr-only">{label}: </span> : null}
        {item.replace(/(\d) (g|mg|kg|ml|l)\b/g, "$1\u00a0$2")}
      </span>
    </li>
  ));
}

function Better({ options, onOpen }: { options: BetterOption[]; onOpen: (code: string) => void }) {
  if (options.length === 0) return null;
  return (
    <section className="mt-7">
      <h2 className="pb-2 text-base font-semibold text-fg-muted">Mai bune de pe același raft</h2>
      <ul className="divide-y divide-line rounded-card bg-panel">
        {options.map((option) => (
          <li key={option.code}>
            <button type="button" onClick={() => onOpen(option.code)} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-100 active:bg-raised">
              {/* Pentru alternative fișierul echipei dă doar Nutri-Score, nu verdictul nostru: nu-l traducem în „bun”.
                  Stă pe rândul al doilea, lângă marcă, ca numele să aibă toată lățimea. */}
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{option.name}</span>
                {option.brand || option.nutriscore ? (
                  <span className="block text-fg-muted">{[option.brand, option.nutriscore ? `Nutri-Score ${option.nutriscore}` : ""].filter(Boolean).join(", ")}</span>
                ) : null}
              </span>
              <CaretRightIcon size={18} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Ieșirile modelelor (docs/ML.md). Cât timp întorc `null`, nu apare nimic. */
function ModelNotes({ product }: { product: ProductSummary }) {
  const nova = product.novaEstimate;
  return (
    <>
      {product.alerts?.map((alert) => (
        <div key={`${alert.source}-${alert.date}-${alert.title}`} role="alert" className="mt-5 flex gap-3 rounded-card bg-panel p-4">
          <WarningIcon size={24} weight="fill" aria-hidden className="mt-0.5 shrink-0 text-danger" />
          <div>
            {/* „Acest lot” doar când brandul ȘI lotul se potrivesc exact (docs/INTERFATA.md §4). */}
            <p className="font-semibold">{alert.match === "exact" ? "Alertă pentru acest produs și lot" : "Alertă pentru un produs similar"}</p>
            <p className="mt-1">{alert.title}</p>
            <p className="mt-1 text-fg-muted">
              {alert.source}, {formatDay(alert.date)}.
            </p>
            {alert.url ? (
              <a href={alert.url} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
                Citește alerta
              </a>
            ) : null}
          </div>
        </div>
      ))}
      {nova ? (
        <p className="mt-5 rounded-card bg-panel p-4">
          Procesare: {NOVA_WORDS[nova.group]}, {nova.certainty} de un model din valorile nutriționale.
        </p>
      ) : null}
    </>
  );
}

/** Sursa într-o propoziție; atingerea ei deschide foaia „Surse”, cu licențele și linkul spre produs. */
function Source({ product, certainty }: { product: ProductSummary; certainty?: string }) {
  const [open, setOpen] = useState(false);
  const details = [certainty ? `Verdict ${certainty} din eticheta produsului.` : "", product.updated ? `Actualizat în Open Food Facts la ${formatDay(product.updated)}.` : ""].filter(Boolean).join(" ");
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="mt-4 min-h-touch py-2 text-left text-fg-muted transition-opacity duration-100 active:opacity-60">
        Sursa: <span className="underline decoration-line-strong underline-offset-4">{product.source}</span>.
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Surse">
        {details ? <p className="text-fg-muted">{details}</p> : null}
        <a href={`https://world.openfoodfacts.org/product/${product.code}`} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
          Vezi produsul în Open Food Facts
        </a>
        <div className="mt-4">
          <SourcesList />
        </div>
      </Sheet>
    </>
  );
}
