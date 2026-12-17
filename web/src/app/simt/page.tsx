"use client";

import { ArrowLeftIcon, CaretRightIcon, CheckIcon, PhoneIcon, UserIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { PersonDrawing } from "@/components/onboarding/drawings";
import { figureOf } from "@/components/onboarding/family-steps";
import { LevelShape } from "@/components/ui/level";
import { MascotPeek } from "@/components/ui/mascot";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/verdict-card";
import { FAMILY_KEY, memberDetails, memberName, readFamily, resolveMember, type Family } from "@/lib/family";
import type { TeamPlace } from "@/lib/places";
import { echo, HOW_MANY, reply, SINCE, SYMPTOMS, type Context } from "@/lib/simt";
import team from "../../../public/data/date.json";

const TEAM: TeamPlace[] = team.locuri;
const STORAGE_KEY = "expozom.rapoarte";
const TITLE = "text-[28px] font-bold leading-tight";
// Linia dintre rânduri e retrasă la text, ca în listele grupate din iOS; inelul de focus intră în rând, altfel îl taie cardul.
const ROW = "flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left font-semibold focus-visible:outline-offset-[-3px] active:bg-raised";
const SEP = "relative before:absolute before:left-4 before:right-0 before:top-0 before:h-px before:bg-line";

/** Cine: indexul membrului, „altcineva” (casa, fără profil) sau null (încă nealeasă). */
type Who = number | "altcineva" | null;

export default function CumMaSimt() {
  const [family, setFamily] = useState<Family | null | undefined>(undefined);
  const [who, setWho] = useState<Who>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [urgent, setUrgent] = useState(false);
  const [saved, setSaved] = useState(true);
  const [erased, setErased] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const callRef = useRef<HTMLAnchorElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    let f: Family | null = null;
    try {
      f = readFamily(JSON.parse(localStorage.getItem(FAMILY_KEY) ?? "null"));
    } catch {}
    setFamily(f);
  }, []);
  useEffect(() => {
    if (urgent) callRef.current?.focus(); // butonul care a deschis ecranul a dispărut: focusul merge pe apel, nu pe <body>
    else if (moved.current) titleRef.current?.focus({ preventScroll: true }); // la fel după fiecare pas
  }, [urgent, answers.length, who]);

  if (family === undefined) return null; // familia se citește din telefon; fără ea nu știm dacă întrebăm „Pentru cine?”

  const members = family?.membri ?? [];
  const member = typeof who === "number" ? resolveMember(family!, who) : null;
  const name = member ? memberName(family!.membri[who as number], who as number) : null;
  const picking = members.length > 0 && who === null;

  const STEPS = [
    { question: name ? `Ce simte ${name}?` : "Ce simți?", options: SYMPTOMS.map((s) => s.label) },
    { question: "De când?", options: SINCE },
    { question: "Câți din casă se simt la fel?", options: [name ? `Doar ${name}` : HOW_MANY[0], ...HOW_MANY.slice(1)] },
  ];
  const step = picking ? null : STEPS[answers.length];

  function go(apply: () => void) {
    moved.current = true;
    apply();
    window.scrollTo(0, 0);
  }

  // Rândul ales se colorează o clipă, ca atingerea să se vadă înainte să apară pasul următor.
  function choose(index: number) {
    if (picked !== null) return;
    setPicked(index);
    window.setTimeout(() => {
      setPicked(null);
      go(() => answer(index));
    }, 180);
  }

  function answer(index: number) {
    const next = [...answers, index];
    setAnswers(next);
    if (next.length < STEPS.length) return;
    setSaved(true);
    setErased(false);
    // shortcut: răspunsul rămâne în localStorage, nu pleacă nicăieri; se leagă de un backend când există M4 și consimțământul GDPR (art. 9).
    try {
      const previous = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...previous, { ce: SYMPTOMS[next[0]].id, deCand: SINCE[next[1]], cati: HOW_MANY[next[2]], la: new Date().toISOString() }]));
    } catch {
      setSaved(false); // mod privat sau spațiu plin: spunem că nu s-a păstrat
    }
  }

  function back() {
    go(() => (answers.length ? setAnswers(answers.slice(0, -1)) : setWho(null)));
  }

  function restart() {
    go(() => {
      setAnswers([]);
      setWho(null);
    });
  }

  function erase() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setErased(true);
  }

  if (urgent) {
    return (
      <div className="pt-12">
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

  if (picking) {
    return (
      <div className="pt-12">
        <h1 ref={titleRef} tabIndex={-1} className={TITLE}>
          Pentru cine?
        </h1>
        {/* Bufnița se uită peste card doar aici: ecranul e calm, fără rândul de urgență. */}
        <div className="relative mt-12">
          <MascotPeek />
          <ul className="overflow-hidden rounded-card bg-panel">
            <li className="px-4 pb-1 pt-3 text-base text-fg-muted">Spune-mi cine nu se simte bine și îți spun ce poți face.</li>
            {members.map((m, i) => {
              const details = memberDetails(m);
              return (
                <li key={i} className={SEP}>
                  <button type="button" onClick={() => go(() => setWho(i))} className={`${ROW} min-h-[72px]`}>
                    <PersonDrawing kind={figureOf(m)} size={48} />
                    <span className="min-w-0 flex-1">
                      <span className="block">{memberName(m, i)}</span>
                      {details ? <span className="block font-normal leading-snug text-fg-muted">{details}</span> : null}
                    </span>
                    <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
                  </button>
                </li>
              );
            })}
            <li className={SEP}>
              <button type="button" onClick={() => go(() => setWho("altcineva"))} className={ROW}>
                <span className="grid w-12 shrink-0 place-items-center text-fg-muted">
                  <UserIcon size={26} aria-hidden />
                </span>
                <span className="flex-1">Altcineva</span>
                <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
              </button>
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const canGoBack = answers.length > 0 || members.length > 0;
  // Rândul de sus își ține locul și gol, ca „Pasul n din 3” și întrebarea să nu se miște când apare „Înapoi”.
  const backRow = (
    <div className="h-touch">
      {canGoBack ? (
        <button type="button" onClick={back} className={`${BTN_SECONDARY} -ml-3`}>
          <ArrowLeftIcon size={20} aria-hidden />
          Înapoi
        </button>
      ) : null}
    </div>
  );

  if (!step) {
    const ctx: Context = member
      ? { member, loc: member.loc ?? null, apa: member.apa ?? [], team: TEAM.find((t) => t.id === member.loc?.id) ?? null }
      : { member: null, loc: family?.loc ?? null, apa: family?.apa ?? [], team: TEAM.find((t) => t.id === family?.loc?.id) ?? null };
    const a = { ce: SYMPTOMS[answers[0]].id, deCand: answers[1], cati: answers[2] };
    const r = reply(a, ctx);
    return (
      <div>
        {backRow}
        <p className="text-base text-fg-muted">{echo(a)}</p>
        <h1 ref={titleRef} tabIndex={-1} className={`${TITLE} mt-1`}>
          {name ? `Ce poți face pentru ${name}` : "Ce poți face acum"}
        </h1>
        {/* Cel mai important e primul și cel mai mare; fără bufniță: pe ecran e și drumul spre 112. */}
        <ul className="mt-5 overflow-hidden rounded-card bg-panel">
          {r.lines.map((line, i) => (
            <li key={line} className={`px-4 py-3 leading-snug ${i === 0 ? "text-xl font-semibold" : `${SEP} text-[17px]`}`}>
              {line}
            </li>
          ))}
          <li className={SEP}>
            <button type="button" onClick={() => setUrgent(true)} className={`${ROW} text-danger`}>
              <PhoneIcon size={22} weight="fill" className="shrink-0" aria-hidden />
              <span className="flex-1">{r.emergency}</span>
              <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
            </button>
          </li>
        </ul>
        {!family?.loc && !member?.loc ? <p className="mt-3 text-base text-fg-muted">Când știm unde locuiești și ce apă bei, pe „Locul meu”, îți spunem mai mult.</p> : null}
        <button type="button" onClick={restart} className={`${BTN_PRIMARY} mt-6`}>
          Gata
        </button>
        <p className="mt-6 text-base text-fg-muted" aria-live="polite">
          {erased
            ? "Răspunsurile au fost șterse de pe acest telefon."
            : saved
              ? "Răspunsul a rămas pe telefonul tău. În versiunea demo nu e trimis nimănui."
              : "Răspunsul nu a putut fi păstrat pe acest telefon."}
        </p>
        {saved && !erased ? (
          <button type="button" onClick={erase} className={`${BTN_SECONDARY} -ml-3`}>
            Șterge răspunsurile de pe telefon
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {backRow}
      <p className="text-base tabular-nums text-fg-muted">
        Pasul {answers.length + 1} din {STEPS.length}
      </p>
      <h1 ref={titleRef} tabIndex={-1} className={`${TITLE} mt-1`}>
        {step.question}
      </h1>

      {/* Listă grupată: un singur container alb, rânduri despărțite de o linie fină. */}
      <ul className="mt-5 overflow-hidden rounded-card bg-panel">
        {answers.length === 0 ? (
          <li>
            {/* Simptomele grave arată întâi 112 (§4). */}
            <button type="button" onClick={() => setUrgent(true)} className={`${ROW} text-danger`}>
              <LevelShape level="ridicat" size={22} />
              <span className="flex-1">Respir foarte greu, am leșinat, sunt confuz sau am sânge în vărsături ori în scaun</span>
              <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
            </button>
          </li>
        ) : null}
        {step.options.map((option, index) => (
          <li key={option} className={index > 0 || answers.length === 0 ? SEP : undefined}>
            <button type="button" onClick={() => choose(index)} className={`${ROW} ${picked === index ? "bg-tint-soft text-primary" : ""}`}>
              <span className="flex-1">{option}</span>
              {picked === index ? (
                <CheckIcon size={20} weight="bold" className="shrink-0" aria-hidden />
              ) : (
                <CaretRightIcon size={18} weight="bold" className="shrink-0 text-fg-muted" aria-hidden />
              )}
            </button>
          </li>
        ))}
      </ul>
      {answers.length === 0 ? <p className="mt-3 text-base text-fg-muted">Trei atingeri și gata. Fără cont și fără nume.</p> : null}
    </div>
  );
}
