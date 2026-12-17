"use client";

import { ArrowLeftIcon, CaretRightIcon, CheckIcon, PhoneIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { LevelShape } from "@/components/ui/level";
import { Mascot, MascotPeek } from "@/components/ui/mascot";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/verdict-card";

/** Trei atingeri: ce simți, de când, câți din casă (docs/INTERFATA.md §4). */
const STEPS = [
  {
    question: "Ce simți?",
    options: ["Stomac: greață, vărsături sau diaree", "Respirație: tuse sau nas înfundat", "Febră sau frisoane", "Piele sau ochi iritați", "Altceva"],
  },
  { question: "De când?", options: ["De azi", "De ieri", "De 2–3 zile", "De mai mult"] },
  { question: "Câți din casă se simt la fel?", options: ["Doar eu", "Doi", "Trei sau mai mulți"] },
] as const;

const STORAGE_KEY = "expozom.rapoarte";
const TITLE = "text-[28px] font-bold leading-tight";
const ROW = "flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left font-semibold active:bg-raised";

export default function CumMaSimt() {
  const [answers, setAnswers] = useState<string[]>([]);
  const [urgent, setUrgent] = useState(false);
  const [saved, setSaved] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const step = STEPS[answers.length];
  const callRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (urgent) callRef.current?.focus(); // butonul care a deschis ecranul a dispărut: focusul merge pe apel, nu pe <body>
  }, [urgent]);

  // Rândul ales se colorează o clipă, ca atingerea să se vadă înainte să apară pasul următor.
  function choose(option: string) {
    if (picked) return;
    setPicked(option);
    window.setTimeout(() => {
      setPicked(null);
      answer(option);
    }, 180);
  }

  function answer(option: string) {
    const next = [...answers, option];
    setAnswers(next);
    if (next.length < STEPS.length) return;
    // shortcut: raportul rămâne în localStorage, nu pleacă nicăieri; se leagă de un backend când există M4 și consimțământul GDPR (art. 9).
    try {
      const previous = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...previous, { ce: next[0], deCand: next[1], cati: next[2], la: new Date().toISOString() }]));
    } catch {
      setSaved(false); // mod privat sau spațiu plin: spunem că nu s-a păstrat
    }
  }

  function erase() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setAnswers([]);
  }

  if (urgent) {
    return (
      <div className="pt-8">
        <h1 className={`${TITLE} text-danger`}>Sună acum la 112</h1>
        <p className="mt-2 text-xl font-semibold leading-snug">Spune ce simți și unde ești.</p>
        {/* Singurul buton roșu din aplicație: aici culoarea de pericol e chiar acțiunea. */}
        <a ref={callRef} href="tel:112" className="mt-6 inline-flex min-h-[60px] w-full items-center justify-center gap-2 rounded-full bg-danger px-6 text-xl font-semibold text-primary-fg">
          <PhoneIcon size={24} weight="fill" aria-hidden />
          Sună la 112
        </a>
        <button type="button" onClick={() => setUrgent(false)} className={`${BTN_SECONDARY} mt-3 w-full`}>
          Nu e urgență
        </button>
      </div>
    );
  }

  if (!step) {
    return (
      <div className="verdict-in pt-8" aria-live="polite">
        <Mascot pose="multumit" size={112} />
        <h1 className={`${TITLE} mt-4`}>Mulțumim.</h1>
        <p className="mt-2 text-xl font-semibold leading-snug">
          {saved ? "Raportul a rămas pe telefonul tău. În versiunea demo nu e trimis nimănui." : "Raportul nu a putut fi păstrat pe acest telefon."}
        </p>
        <p className="mt-3 text-fg-muted">Dacă te simți mai rău, sună medicul de familie.</p>
        <button type="button" onClick={() => setAnswers([])} className={`${BTN_PRIMARY} mt-6`}>
          Gata
        </button>
        {saved ? (
          <button type="button" onClick={erase} className="mt-2 min-h-touch w-full font-semibold text-primary">
            Șterge rapoartele de pe telefon
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div className="flex min-h-touch items-center gap-1 text-base text-fg-muted">
        {answers.length > 0 ? (
          <button type="button" onClick={() => setAnswers(answers.slice(0, -1))} aria-label="Înapoi" className="-ml-3 grid h-touch w-touch place-items-center rounded-full text-primary active:bg-raised">
            <ArrowLeftIcon size={24} />
          </button>
        ) : null}
        <span className="tabular-nums">
          Pasul {answers.length + 1} din {STEPS.length}
        </span>
      </div>
      <h1 className={TITLE}>{step.question}</h1>

      {/* Listă grupată: un singur container alb, rânduri despărțite de o linie fină. La primul pas, bufnița se uită peste margine. */}
      <div className={`relative ${answers.length === 0 ? "mt-12" : "mt-5"}`}>
        {answers.length === 0 ? <MascotPeek /> : null}
        <ul className="overflow-hidden rounded-card bg-panel">
          {answers.length === 0 ? (
            <>
              <li className="px-4 pb-1 pt-3 text-base text-fg-muted">Trei atingeri și gata. Fără cont și fără nume.</li>
              <li>
                {/* Simptomele grave arată întâi 112 (§4). */}
                <button type="button" onClick={() => setUrgent(true)} className={`${ROW} text-danger`}>
                  <LevelShape level="ridicat" size={22} />
                  <span className="flex-1">Respir foarte greu, am leșinat, sunt confuz sau am sânge în vărsături ori în scaun</span>
                  <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
                </button>
              </li>
            </>
          ) : null}
          {step.options.map((option, index) => (
            <li key={option} className={index > 0 || answers.length === 0 ? "border-t border-line" : undefined}>
              <button type="button" onClick={() => choose(option)} className={`${ROW} ${picked === option ? "bg-tint-soft text-primary" : ""}`}>
                <span className="flex-1">{option}</span>
                {picked === option ? (
                  <CheckIcon size={20} weight="bold" className="shrink-0" aria-hidden />
                ) : (
                  <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
