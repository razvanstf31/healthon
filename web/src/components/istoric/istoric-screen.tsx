"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LevelShape } from "@/components/ui/level";
import { BTN_SECONDARY } from "@/components/ui/verdict-card";
import { clearHistory, readHistory, type HistoryEntry } from "@/lib/food/history";
import { RULES } from "@/lib/food/verdict";
import { clearReports, dayWords, newestFirst, readReports, reportDetails, symptomLabel, type Report } from "@/lib/istoric";
import { LEVELS } from "@/lib/levels";

const TITLE = "text-[28px] font-bold leading-tight";
const TEXT_LINK = "inline-flex min-h-touch items-center font-semibold text-primary transition-opacity duration-100 active:opacity-60";
// Linia dintre rânduri e retrasă la text, ca în „Cum mă simt”.
const SEP = "relative before:absolute before:left-4 before:right-0 before:top-0 before:h-px before:bg-line";
const ROW = "min-h-[56px] px-4 py-3 leading-snug";

const SCAN_LINK = { href: "/mananc?scan=1", label: "Scanează un produs" };
const FEEL_LINK = { href: "/simt", label: "Spune cum te simți" };

/**
 * „Istoric”: ce a făcut omul pe telefon, într-un loc. Produsele scanate (lib/food/history) și răspunsurile din „Cum mă
 * simt” (lib/istoric). Rândurile sunt doar de citit: nici „Ce mănânc”, nici „Cum mă simt” nu se pot deschide direct
 * pe un produs sau pe un răspuns salvat. Ștergerea e pe secțiune și cere o confirmare.
 */
export function HistoryScreen() {
  const [scans, setScans] = useState<HistoryEntry[] | null>(null);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [notice, setNotice] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setScans(newestFirst(readHistory()));
    setReports(readReports());
  }, []);

  const now = new Date();
  const loaded = scans !== null && reports !== null;
  const nothing = loaded && scans.length === 0 && reports.length === 0;

  function cleared(message: string) {
    setNotice(message);
    titleRef.current?.focus({ preventScroll: true }); // butonul care a șters a dispărut: focusul rămâne pe pagină, nu pe <body>
  }

  return (
    <div className="pt-12">
      <h1 ref={titleRef} tabIndex={-1} className={TITLE}>
        Istoric
      </h1>
      <p role="status" className="mt-1 min-h-[1.5em] text-base text-fg-muted">
        {notice}
      </p>

      {!loaded ? null : nothing ? (
        <div>
          <p className="text-lg leading-snug">Aici se strâng produsele pe care le scanezi și cum te-ai simțit. Deocamdată nu e nimic.</p>
          <div className="mt-2 flex flex-col items-start">
            <Link href={SCAN_LINK.href} className={TEXT_LINK}>
              {SCAN_LINK.label}
            </Link>
            <Link href={FEEL_LINK.href} className={TEXT_LINK}>
              {FEEL_LINK.label}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <Section
            id="scanate"
            title="Ce am scanat"
            empty="Nu ai scanat încă niciun produs."
            link={SCAN_LINK}
            clear={{ label: "Șterge produsele scanate", question: "Ștergi toate produsele scanate de pe acest telefon?" }}
            onClear={() => {
              clearHistory();
              setScans([]);
              cleared("Produsele scanate au fost șterse de pe acest telefon.");
            }}
            rows={scans.map((e) => (
              <li key={e.code} className={`${ROW} ${SEP}`}>
                <span className="flex items-start gap-3">
                  <span className="mt-1">
                    <LevelShape level={e.level} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold">{e.name}</span>
                    <span className="block text-fg-muted">
                      <span className={`font-semibold ${LEVELS[e.level].text}`}>{RULES[e.level].title}</span>,{" "}
                      <time dateTime={e.date}>{dayWords(e.date, now)}</time>
                    </span>
                  </span>
                </span>
              </li>
            ))}
          />
          <Section
            id="simtit"
            title="Cum m-am simțit"
            empty="Nu ai spus încă cum te simți."
            link={FEEL_LINK}
            clear={{ label: "Șterge răspunsurile", question: "Ștergi toate răspunsurile de pe acest telefon?" }}
            onClear={() => {
              clearReports();
              setReports([]);
              cleared("Răspunsurile au fost șterse de pe acest telefon.");
            }}
            rows={reports.map((r) => (
              <li key={r.la} className={`${ROW} ${SEP}`}>
                <span className="block font-semibold">{symptomLabel(r)}</span>
                <span className="block text-fg-muted">
                  Notat <time dateTime={r.la}>{dayWords(r.la, now)}</time>. {reportDetails(r)}.
                </span>
              </li>
            ))}
          />
          <p className="mt-8 text-base text-fg-muted">Tot ce e aici stă doar pe telefonul tău.</p>
        </>
      )}
    </div>
  );
}

function Section({
  id,
  title,
  rows,
  empty,
  link,
  clear,
  onClear,
}: {
  id: string;
  title: string;
  rows: ReactNode[];
  empty: string;
  link: { href: string; label: string };
  clear: { label: string; question: string };
  onClear: () => void;
}) {
  return (
    <section aria-labelledby={id} className="mt-8 first-of-type:mt-4">
      <h2 id={id} className="pb-2 text-base font-semibold text-fg-muted">
        {title}
      </h2>
      {rows.length ? (
        <>
          {/* Primul rând nu are linie deasupra: o taie cardul rotunjit. */}
          <ul className="overflow-hidden rounded-card bg-panel [&>li:first-child]:before:hidden">{rows}</ul>
          <ClearControl {...clear} onConfirm={onClear} />
        </>
      ) : (
        <div className="rounded-card bg-panel px-4 pb-1 pt-3">
          <p className="leading-snug">{empty}</p>
          <Link href={link.href} className={`${TEXT_LINK}`}>
            {link.label}
          </Link>
        </div>
      )}
    </section>
  );
}

/** Ștergerea cere o a doua atingere, pe loc: întrebarea ia locul butonului, iar focusul stă pe „Nu, las”, varianta fără pierdere. */
function ClearControl({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  useEffect(() => {
    if (asking) keepRef.current?.focus();
    else if (wasAsking.current) openRef.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  if (!asking)
    return (
      <button ref={openRef} type="button" onClick={() => setAsking(true)} className={`${BTN_SECONDARY} -ml-3 mt-1`}>
        {label}
      </button>
    );
  return (
    <div role="group" aria-label={question} className="mt-3">
      <p className="leading-snug">{question}</p>
      <div className="-ml-3 mt-1 flex flex-wrap">
        <button type="button" onClick={onConfirm} className={`${BTN_SECONDARY} !text-danger`}>
          Da, șterge
        </button>
        <button ref={keepRef} type="button" onClick={() => setAsking(false)} className={BTN_SECONDARY}>
          Nu, las
        </button>
      </div>
    </div>
  );
}
