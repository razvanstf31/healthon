"use client";

import { BabyIcon, CheckIcon, HouseIcon, PersonIcon, PipeIcon, WindIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PlacePicker } from "@/components/loc/place-picker";
import { LevelShape } from "@/components/ui/level";
import { Mascot } from "@/components/ui/mascot";
import { BTN_PRIMARY } from "@/components/ui/verdict-card";
import { householdSummary, type Person } from "@/lib/household";
import type { Household, Level, Place } from "@/lib/types";

const ExpoMap = dynamic(() => import("@/components/map/expo-map"), { ssr: false });

export type FlowResult = { place: Place | null; household: Household; people: Person[] };

const STEPS = ["Loc", "Fântână", "Cine e acasă", "Fișa ta"];
const TITLES = ["", "Unde locuiești?", "Ai fântână?", "Cine e acasă?", "Fișa ta"];
const ROMANIA: [number, number] = [24.97, 45.94];
const COUNTRY_ZOOM = 4.5; // the whole country in the 200 px band (MapLibre tiles are 512 px)
const TEXT_BTN = "inline-flex min-h-touch items-center px-1 text-[17px] font-semibold text-primary";
const PEOPLE: { id: Person; label: string; Icon: typeof BabyIcon }[] = [
  { id: "bebelus", label: "Un bebeluș", Icon: BabyIcon },
  { id: "gravida", label: "O gravidă", Icon: PersonIcon },
  { id: "astm", label: "Cineva cu astm", Icon: WindIcon },
];

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Prima deschidere (Figma, cadrele 0a–0e): salut, apoi patru pași pe o cale, cu bufnița deasupra pasului curent.
 * Fiecare răspuns o face să sară și schimbă titlul în replica ei; după o clipă (700 ms) calea merge mai departe.
 */
export function Onboarding({
  places,
  initial,
  startStep,
  lineFor,
  levelFor,
  onClose,
}: {
  places: Place[];
  initial: FlowResult;
  startStep: number;
  /** Replica bufniței după alegerea locului, din datele echipei. */
  lineFor: (place: Place) => string;
  /** Nivelul verdictului, desenat pe ultimul nod când fișa e gata. */
  levelFor: (place: Place, h: Household) => Level | null;
  onClose: (result: FlowResult) => void;
}) {
  const [step, setStep] = useState(startStep);
  const [place, setPlace] = useState(initial.place);
  const [fantana, setFantana] = useState(initial.household.fantana);
  const [people, setPeople] = useState(initial.people);
  const [nobody, setNobody] = useState(initial.household.vulnerabil === false && initial.people.length === 0);
  const [reply, setReply] = useState<{ text: string; pose: "multumit" | "nu-stiu" } | null>(null);
  const [hop, setHop] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Gestul „înapoi” al telefonului duce la pasul anterior: fiecare pas înainte lasă o intrare în istoric (fără alt URL).
  const pushed = useRef(0);
  useEffect(() => {
    const back = () => {
      if (pushed.current === 0) return;
      pushed.current -= 1;
      clearTimeout(timer.current);
      setReply(null);
      setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  const household: Household = { fantana, vulnerabil: people.length > 0 ? true : nobody ? false : null };
  const result: FlowResult = { place, household, people };

  function go(next: number) {
    clearTimeout(timer.current);
    setReply(null);
    if (next > step && next < 4) {
      window.history.pushState(null, "");
      pushed.current += 1;
    }
    setStep(next);
  }

  /** La ieșire, intrările pașilor se scot din istoric, ca „înapoi” de pe fișă să nu calce pe loc. */
  function close(r: FlowResult) {
    const n = pushed.current;
    pushed.current = 0;
    if (n) window.history.go(-n);
    onClose(r);
  }

  /** Reacția la un răspuns: saltul, replica, apoi pasul următor după o clipă (`wait`; imediat cu mișcare redusă). */
  function answered(text: string, pose: "multumit" | "nu-stiu", next: number, wait = 700) {
    setReply({ text, pose });
    setHop((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go(next), reducedMotion() ? 0 : wait);
  }

  function finish() {
    go(4);
    timer.current = setTimeout(() => close(result), reducedMotion() ? 0 : 600);
  }

  function toggle(id: Person) {
    setNobody(false);
    setPeople((list) => (list.includes(id) ? list.filter((p) => p !== id) : [...list, id]));
    setHop((n) => n + 1);
  }

  if (step === 0) {
    return (
      <Layer>
        <div className="flex flex-1 flex-col justify-center pt-10">
          <Mascot pose="salut" size={160} />
          <h1 className="mt-6 text-[28px] font-bold leading-tight">Bună! Îți arăt ce înseamnă pentru tine apa, aerul și mâncarea.</h1>
        </div>
        <div className="pb-4 pt-6">
          <button type="button" className={BTN_PRIMARY} onClick={() => go(1)}>
            Începe
          </button>
        </div>
      </Layer>
    );
  }

  const current = step - 1;
  const lastLevel = step === 4 && place ? levelFor(place, household) : null;
  return (
    <Layer>
      <div className="flex min-h-touch justify-end">
        {step < 4 ? (
          <button type="button" className={TEXT_BTN} onClick={() => close(result)}>
            Sari peste
          </button>
        ) : null}
      </div>

      {/* Calea: bufnița stă deasupra pasului curent și se mută cu el. */}
      <nav aria-label="Pași" className="relative pt-[84px]">
        <span
          className={`absolute top-0 -translate-x-1/2 transition-[left,opacity,transform] duration-[320ms] ease-out motion-reduce:transition-none ${step === 4 ? "-translate-y-3 opacity-0 !duration-[240ms]" : ""}`}
          style={{ left: nodeLeft(current) }}
        >
          <Mascot pose={reply?.pose ?? "privire"} size={80} hopKey={hop} />
        </span>
        <PathLine progress={current / 3} />
        <ol className="relative h-12">
          {STEPS.map((label, i) => {
            const done = i < current || (step === 4 && i === 3);
            return (
              <li
                key={label}
                aria-current={i === current && step < 4 ? "step" : undefined}
                className="absolute top-1/2 grid h-touch w-touch -translate-x-1/2 -translate-y-1/2 place-items-center"
                style={{ left: nodeLeft(i) }}
              >
                {done && i < 3 ? (
                  <button type="button" aria-label={`Înapoi la pasul ${i + 1}: ${label}`} onClick={() => go(i + 1)} className="grid h-touch w-touch place-items-center">
                    <DoneDot />
                  </button>
                ) : done ? (
                  lastLevel ? <LevelShape level={lastLevel} size={24} /> : <DoneDot />
                ) : i === current ? (
                  <span className="h-6 w-6 rounded-full border-[3px] border-primary bg-panel" />
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-primary-line bg-panel" />
                )}
                {done && i < 3 ? null : <span className="sr-only">{label}</span>}
              </li>
            );
          })}
        </ol>
      </nav>
      <p aria-live="polite" className="sr-only">
        Pasul {current + 1} din 4: {STEPS[current]}
      </p>

      {place ? <p className="mt-2 text-fg-muted">{householdSummary(place.name, household, people)}</p> : null}
      <h1 aria-live="polite" className="mt-1 text-[28px] font-bold leading-tight">
        {reply?.text ?? TITLES[step]}
      </h1>

      {step === 1 ? (
        <>
          <div className="-mx-4 mt-4 h-[200px] bg-raised [&_.expo-credit]:bottom-7">
            {/* Aceeași hartă zboară de la țară la loc (900 ms), apoi apare acul. */}
            <ExpoMap variant="plain" center={place?.center ?? ROMANIA} zoom={place ? 11 : COUNTRY_ZOOM} pin={place !== null} className="h-[200px]" />
          </div>
          <div className="relative z-10 -mx-4 -mt-5 flex-1 rounded-t-panel bg-panel px-4 pb-6 pt-3">
            <PlacePicker
              places={places}
              current={place ?? undefined}
              onPick={(p) => {
                setPlace(p);
                const line = lineFor(p);
                // Mai lung decât la ceilalți pași: zborul hărții (900 ms) plus timp de citit replica.
                answered(line, line.startsWith("Aici nu") ? "nu-stiu" : "multumit", 2, 1800);
              }}
            />
          </div>
        </>
      ) : null}

      {step === 2 ? (
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[
            { value: true, label: "Am fântână", Icon: WellIcon, line: "Atunci ne uităm întâi la apă." },
            { value: false, label: "Apă de la rețea", Icon: PipeIcon, line: "Bine, apa de la rețea e verificată de operator." },
          ].map(({ value, label, Icon, line }) => {
            const on = fantana === value;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setFantana(value);
                  answered(line, "multumit", 3);
                }}
                className={`relative flex h-48 flex-col justify-end gap-3 rounded-card p-5 text-left transition-transform duration-100 active:scale-[0.98] motion-reduce:transform-none ${on ? "bg-tint-soft text-primary" : "bg-panel"}`}
              >
                {on ? (
                  <span className="absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-fg">
                    <CheckIcon size={16} weight="bold" aria-hidden />
                  </span>
                ) : null}
                <Icon size={36} aria-hidden />
                <span className="text-[17px] font-semibold text-fg">{label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {step === 3 ? (
        <>
          <ul className="mt-6 divide-y divide-line overflow-hidden rounded-card bg-panel">
            {[...PEOPLE.map((p) => ({ ...p, on: people.includes(p.id), onClick: () => toggle(p.id) })), {
              id: "nimeni",
              label: "Nimeni dintre ei",
              Icon: HouseIcon,
              on: nobody,
              onClick: () => {
                setPeople([]);
                setNobody((x) => !x);
                setHop((n) => n + 1);
              },
            }].map(({ id, label, Icon, on, onClick }) => (
              <li key={id}>
                <button type="button" role="checkbox" aria-checked={on} onClick={onClick} className="flex min-h-[56px] w-full items-center gap-3 px-4 text-left text-[17px] active:bg-raised">
                  <Icon size={22} aria-hidden className="shrink-0 text-fg-muted" />
                  <span className="flex-1">{label}</span>
                  {on ? <CheckIcon size={20} weight="bold" aria-hidden className="shrink-0 text-primary" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-auto pb-4 pt-6">
            <button type="button" className={BTN_PRIMARY} onClick={finish}>
              Arată-mi fișa
            </button>
          </div>
        </>
      ) : null}
    </Layer>
  );
}

/** Stratul peste tot ecranul, inclusiv bara de jos. */
function Layer({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex min-h-full max-w-lg flex-col px-4">{children}</div>
    </div>
  );
}

/** Poziția nodului `i` din 4, cu primul și ultimul nod la 24 px de margini. */
const nodeLeft = (i: number) => `calc(24px + (100% - 48px) * ${i / 3})`;

function PathLine({ progress }: { progress: number }) {
  // Calea se desenează de la stânga la dreapta la apariție (240 ms), apoi se umple până la pasul curent.
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div
      aria-hidden
      className={`absolute left-6 right-6 top-[108px] h-[3px] origin-left -translate-y-1/2 bg-primary-line transition-transform duration-[240ms] ease-out motion-reduce:transition-none ${drawn ? "scale-x-100" : "scale-x-0"}`}
    >
      <div className="h-full bg-primary transition-[width] duration-[240ms] ease-out motion-reduce:transition-none" style={{ width: `${progress * 100}%` }} />
    </div>
  );
}

function DoneDot() {
  return (
    <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-fg">
      <CheckIcon size={12} weight="bold" aria-hidden />
    </span>
  );
}

/** Fântâna cu acoperiș și găleată, desenată ca un icon Phosphor (256 × 256, linie de 16): casa ar spune „acasă”, nu „fântână”. */
function WellIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M40 88 128 40l88 48" />
      <path d="M72 72v88M184 72v88M72 104h112M128 104v24" />
      <rect x="112" y="128" width="32" height="24" rx="4" />
      <rect x="48" y="160" width="160" height="56" rx="8" />
      <path d="M48 188h160" />
    </svg>
  );
}
