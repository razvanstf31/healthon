"use client";

import { ArrowClockwiseIcon, BarcodeIcon, CaretRightIcon, WarningIcon } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";
import { BTN_PRIMARY, BTN_SECONDARY, VerdictCard } from "@/components/ui/verdict-card";
import { NO_DATA } from "@/lib/food/demo";
import type { BetterOption, ProductResult, ProductSummary } from "@/lib/food/types";
import { Mascot } from "@/components/ui/mascot";
import { LabelPhoto } from "./label-photo";

const NOVA_WORDS = { 1: "neprocesat sau puțin procesat", 2: "ingredient de bucătărie", 3: "procesat", 4: "ultraprocesat" } as const;
const TEXT_BUTTON = "inline-flex min-h-touch items-center font-semibold text-primary";

/** „3 martie 2026”, din AAAA-LL-ZZ sau ISO. */
export function formatDay(isoDate: string, month: "long" | "short" = "long"): string {
  const date = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00Z` : isoDate);
  return date.toLocaleDateString("ro-RO", { day: "numeric", month, year: month === "long" ? "numeric" : undefined });
}

/** Ecranul după scanare: verdict, „Nu avem date” sau eroare. Un singur buton principal pe ecran. */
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
  const scanAgain = (primary: boolean) => (
    <button type="button" onClick={onScanAgain} className={`${primary ? BTN_PRIMARY : `${BTN_SECONDARY} w-full`} mt-6`}>
      <BarcodeIcon size={22} weight="bold" aria-hidden />
      Scanează alt produs
    </button>
  );

  if (result.status === "error")
    return (
      <article>
        {title("Nu am putut verifica produsul")}
        <p className="mt-3">{result.message}</p>
        {result.code ? (
          <button type="button" onClick={onRetry} className={`${BTN_PRIMARY} mt-6`}>
            <ArrowClockwiseIcon size={22} weight="bold" aria-hidden />
            Încearcă din nou
          </button>
        ) : null}
        {scanAgain(!result.code)}
      </article>
    );

  if (result.status === "found")
    return (
      <article>
        <Header product={result}>{title(result.name)}</Header>
        <ModelNotes product={result} />
        <div className="mt-5">
          <VerdictCard verdict={result.verdict}>{result.verdict.why ? <p className="text-fg-muted">{result.verdict.why}</p> : null}</VerdictCard>
        </div>
        <Facts heading="Minusuri" sign="−" tone="text-danger" items={result.minuses} />
        <Facts heading="Plusuri" sign="+" tone="text-ok" items={result.pluses} />
        <Facts heading="Bine de știut" items={result.neutral} />
        <Better options={result.better} onOpen={onOpen} />
        <Source product={result} certainty={result.verdict.certainty} />
        {scanAgain(true)}
      </article>
    );

  // „Nu avem date” e ecran principal, nu eroare: 75% din produsele românești din Open Food Facts (docs/INTERFATA.md §4).
  const texts = result.status === "no_data" ? result : NO_DATA;
  return (
    <article>
      {result.status === "no_data" ? (
        <Header product={result}>{title(result.name)}</Header>
      ) : (
        <>
          {title(`Codul ${result.code}`)}
          <p className="mt-1 text-fg-muted">Produsul nu e încă în Open Food Facts.</p>
        </>
      )}
      {result.status === "no_data" ? <ModelNotes product={result} /> : null}
      <Mascot pose="nu-stiu" size={96} className="mt-5" />
      <div className="mt-3">
        <VerdictCard
          verdict={{ level: "necunoscut", title: texts.title, action: texts.message, note: "Asta nu înseamnă că e bun sau rău: lipsesc datele.", why: "" }}
          cta={<LabelPhoto label={texts.button} />}
        />
      </div>
      {result.status === "no_data" ? <Source product={result} /> : null}
      {scanAgain(false)}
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

/** Listă grupată: un singur card alb, rânduri de 56 px despărțite de un fir. Semnul e text, nu doar culoare. */
function Facts({ heading, sign, tone, items }: { heading: string; sign?: string; tone?: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-6">
      <h2 className="px-4 pb-1.5 text-base font-semibold text-fg-muted">{heading}</h2>
      <ul className="divide-y divide-line rounded-card bg-panel">
        {items.map((item) => (
          <li key={item} className="flex min-h-[56px] items-center gap-3 px-4 py-2 tabular-nums">
            {sign ? (
              <span aria-hidden className={`w-4 shrink-0 text-center text-xl font-bold ${tone}`}>
                {sign}
              </span>
            ) : null}
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Better({ options, onOpen }: { options: BetterOption[]; onOpen: (code: string) => void }) {
  if (options.length === 0) return null;
  return (
    <section className="mt-6">
      <h2 className="px-4 pb-1.5 text-base font-semibold text-fg-muted">Mai bune de pe același raft</h2>
      <ul className="divide-y divide-line rounded-card bg-panel">
        {options.map((option) => (
          <li key={option.code}>
            <button type="button" onClick={() => onOpen(option.code)} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left active:bg-raised">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{option.name}</span>
                {option.brand ? <span className="block text-fg-muted">{option.brand}</span> : null}
              </span>
              {option.nutriscore ? <span className="shrink-0 text-fg-muted">Nutri-Score {option.nutriscore}</span> : null}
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

function Source({ product, certainty }: { product: ProductSummary; certainty?: string }) {
  return (
    <div className="mt-6 px-4 text-fg-muted">
      <p>
        Sursa: {product.source}.{product.updated ? ` Actualizat la ${formatDay(product.updated)}.` : ""}
        {certainty ? ` Verdict ${certainty} din eticheta produsului.` : ""}
      </p>
      <a href={`https://world.openfoodfacts.org/product/${product.code}`} target="_blank" rel="noopener noreferrer" className={TEXT_BUTTON}>
        Vezi produsul în Open Food Facts
      </a>
    </div>
  );
}
