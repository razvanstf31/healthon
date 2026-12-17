"use client";

import { CaretRightIcon, KeyboardIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BarcodeScanner } from "@/components/scan/barcode-scanner";
import { formatDay, ProductView } from "@/components/scan/product-view";
import { LevelShape } from "@/components/ui/level";
import { Mascot, MascotPeek } from "@/components/ui/mascot";
import { Sheet } from "@/components/ui/sheet";
import { BTN_PRIMARY, VerdictSkeleton } from "@/components/ui/verdict-card";
import { manualCodeHint, toLookupCode } from "@/lib/food/gtin";
import { clearHistory, readHistory, saveScan, type HistoryEntry } from "@/lib/food/history";
import type { ProductResult } from "@/lib/food/types";
import { RULES } from "@/lib/food/verdict";
import { LEVELS } from "@/lib/levels";

// Produsele echipei din demo/date.json: unul cu date, unul fără (docs/INTERFATA.md §8).
const EXAMPLES = [
  { code: "5941006101566", label: "Eugenia, cu date" },
  { code: "5948539411612", label: "Petit beurre, fără date" },
];

type View = { name: "scan" } | { name: "loading"; code: string } | { name: "result"; result: ProductResult };

/** „Ce mănânc” se deschide direct pe cameră (alegerea proprietarului); codul scris și istoricul stau în foi de jos. */
export function FoodScreen({ autoScan }: { autoScan: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<View>({ name: "scan" });
  const [sheet, setSheet] = useState<"manual" | "history" | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const request = useRef(0);

  useEffect(() => setHistory(readHistory()), []);

  // Butonul din mijlocul barei duce la `?scan=1`: de pe un rezultat, înapoi la cameră. Scoatem parametrul, ca următoarea atingere să fie iar o schimbare.
  useEffect(() => {
    if (!autoScan) return;
    setView({ name: "scan" });
    router.replace("/mananc", { scroll: false });
  }, [autoScan, router]);

  async function lookup(code: string) {
    const id = ++request.current;
    setSheet(null);
    setView({ name: "loading", code });
    window.scrollTo(0, 0);
    let result: ProductResult;
    try {
      result = await (await fetch(`/api/produs/${code}`)).json();
    } catch {
      result = { status: "error", code, message: "Nu am primit răspuns. Verifică internetul și încearcă din nou." };
    }
    if (id !== request.current) return; // a venit între timp altă căutare
    setView({ name: "result", result });
    if (result.status === "found" || result.status === "no_data")
      setHistory(saveScan({ code: result.code, name: result.name, level: result.status === "found" ? result.verdict.level : "necunoscut", date: new Date().toISOString() }));
  }

  // Rânduri de listă grupată, ca istoricul: nu butoane-pastilă (Figma › Rând).
  const examples = (
    <section aria-labelledby="exemple">
      <h2 id="exemple" className="pb-2 text-base font-semibold text-fg-muted">
        Încearcă un exemplu
      </h2>
      <ul className="divide-y divide-line rounded-card bg-raised">
        {EXAMPLES.map((example) => (
          <li key={example.code}>
            <button type="button" onClick={() => lookup(example.code)} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left font-medium active:bg-line">
              <span className="flex-1">{example.label}</span>
              <CaretRightIcon size={18} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      {view.name === "scan" ? (
        <>
          <h1 className="sr-only">Ce mănânc</h1>
          <BarcodeScanner
            onCode={lookup}
            onManual={() => setSheet("manual")}
            onHistory={() => setSheet("history")}
            fallback={
              <>
                <button type="button" onClick={() => setSheet("manual")} className={BTN_PRIMARY}>
                  <KeyboardIcon size={22} weight="bold" aria-hidden />
                  Introdu codul
                </button>
                <div className="mt-6">{examples}</div>
                {history.length > 0 ? (
                  <button type="button" onClick={() => setSheet("history")} className="mt-4 inline-flex min-h-touch items-center font-semibold text-primary transition-opacity duration-100 active:opacity-60">
                    Vezi istoricul
                  </button>
                ) : null}
              </>
            }
          />
        </>
      ) : view.name === "loading" ? (
        <div>
          <p className="tabular-nums text-fg-muted" role="status">
            Caut codul {view.code}
          </p>
          <div className="mt-4">
            <VerdictSkeleton />
          </div>
        </div>
      ) : (
        <ProductView
          result={view.result}
          onScanAgain={() => setView({ name: "scan" })}
          onRetry={() => view.result.status === "error" && view.result.code && lookup(view.result.code)}
          onOpen={lookup}
        />
      )}

      <Sheet open={sheet === "manual"} onClose={() => setSheet(null)} title="Introdu codul">
        {/* Montat doar cât e deschisă foaia: câmpul pornește gol de fiecare dată. */}
        {sheet === "manual" ? <ManualEntry onCode={lookup} /> : null}
      </Sheet>

      <Sheet open={sheet === "history"} onClose={() => setSheet(null)} title="Istoric">
        {history.length > 0 ? (
          <>
            <ul className="divide-y divide-line rounded-card bg-raised">
              {history.map((entry) => (
                <li key={entry.code}>
                  <button type="button" onClick={() => lookup(entry.code)} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left active:bg-line">
                    <LevelShape level={entry.level} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{entry.name}</span>
                      <time dateTime={entry.date} className="block text-fg-muted">
                        {formatDay(entry.date, "short")}
                      </time>
                    </span>
                    <span className={`shrink-0 font-semibold ${LEVELS[entry.level].text}`}>{RULES[entry.level].title}</span>
                    <CaretRightIcon size={18} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                clearHistory();
                setHistory([]);
              }}
              className="mt-2 inline-flex min-h-touch items-center font-semibold text-primary transition-opacity duration-100 active:opacity-60"
            >
              Șterge istoricul
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center text-center">
            <Mascot pose="privire" size={96} />
            <p className="mt-3 text-fg-muted">Produsele pe care le scanezi apar aici.</p>
          </div>
        )}
        <div className="mt-6">{examples}</div>
      </Sheet>
    </>
  );
}

/** Codul scris de mână, pentru când camera nu merge sau codul e greu de citit. Butonul pornește doar cu un cod valid. */
function ManualEntry({ onCode }: { onCode: (code: string) => void }) {
  const [value, setValue] = useState("");
  const code = toLookupCode(value);
  const hint = manualCodeHint(value);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (code) onCode(code);
  }

  return (
    <form onSubmit={submit} noValidate>
      {/* Bufnița se uită peste card; replica ei e primul rând. Marginea de sus îi face loc în zona care derulează. */}
      <div className="relative mt-12 rounded-card bg-raised p-4">
        <MascotPeek />
        <p id="cod-sfat" className="font-semibold">
          Codul are 8 sau 13 cifre, sub liniile negre.
        </p>
        <input
          id="cod-produs"
          // Atributul (nu prop-ul React) e citit de showModal(): tastatura numerică apare direct pe câmp, nu pe „Închide”.
          ref={(input) => input?.setAttribute("autofocus", "")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={20}
          placeholder="Cifrele de sub codul de bare"
          aria-label="Codul de bare"
          aria-invalid={hint?.wrong ? true : undefined}
          aria-describedby={hint ? "cod-sfat cod-motiv" : "cod-sfat"}
          className="mt-3 min-h-touch w-full rounded-control bg-panel px-4 text-lg tabular-nums text-fg placeholder:text-fg-muted"
        />
      </div>
      <p id="cod-motiv" aria-live="polite" className={`mt-2 min-h-[1.5em] tabular-nums ${hint?.wrong ? "text-danger" : "text-fg-muted"}`}>
        {hint?.text}
      </p>
      <button type="submit" disabled={!code} className={`${BTN_PRIMARY} mt-2`}>
        Caută produsul
      </button>
    </form>
  );
}
