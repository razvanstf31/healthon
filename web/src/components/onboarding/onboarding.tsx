"use client";

import { CheckIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { PlacePicker } from "@/components/loc/place-picker";
import { LevelShape } from "@/components/ui/level";
import { BTN_PRIMARY } from "@/components/ui/verdict-card";
import { FamilyDrawing, PersonDrawing, WaterDrawing } from "./drawings";
import { FamilyList, MemberProfile, figureOf } from "./family-steps";
import { Owl, type OwlPose } from "./owl";
import { cleanMember, familySummary, memberName, toggleWater as toggled, toLegacy, WATERS, type Family, type Member, type Water } from "@/lib/family";
import type { Household, Level, Place } from "@/lib/types";

const ExpoMap = dynamic(() => import("@/components/map/expo-map"), { ssr: false });

const STEPS = ["Loc", "Apa", "Familia", "Fișa ta"];
const TITLES = ["Bună! Îți arăt ce înseamnă pentru tine apa, aerul și mâncarea.", "Unde locuiți?", "Ce apă beți?", "Cine e în familie?", "Fișa ta"];
const ROMANIA: [number, number] = [24.97, 45.94];
const COUNTRY_ZOOM = 4.5; // the whole country in the 200 px band (MapLibre tiles are 512 px)
const TEXT_BTN = "inline-flex min-h-touch items-center px-1 text-[17px] font-semibold text-primary";
/** Bara butonului principal: lipită jos cât pasul derulează, pe fundalul ecranului (fără voal). */
const FOOTER = "sticky bottom-0 z-10 -mx-4 mt-auto bg-bg px-4 pb-4 pt-4";

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Prima deschidere (Figma, cadrele 0a–0e): salut, apoi patru pași pe o cale. Bufnița stă pe ecran tot drumul și
 * întrebarea e replica ei; fiecare răspuns se confirmă, o face să sară și schimbă replica, apoi pasul pleacă.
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
  /** Familia de până acum (a „Locului meu”), sau null la prima deschidere. Ecranul care o deschide o și salvează. */
  initial: Family | null;
  startStep: number;
  /** Replica bufniței după alegerea locului, din datele echipei. */
  lineFor: (place: Place) => string;
  /** Nivelul verdictului, desenat pe ultimul nod când fișa e gata. */
  levelFor: (place: Place, h: Household) => Level | null;
  onClose: (family: Family) => void;
}) {
  const [step, setStep] = useState(startStep);
  const [family, setFamily] = useState<Family>(() => initial ?? { loc: null, apa: [], membri: [] });
  /** Profilul deschis la pasul „Cine e în familie?”: un sub-ecran al aceluiași pas, pe aceeași cale. */
  const [editing, setEditing] = useState<{ i: number; isNew: boolean } | null>(null);
  const place = family.loc;
  const [reply, setReply] = useState<{ text: string; pose: OwlPose } | null>(null);
  const [hop, setHop] = useState(0);
  const [nod, setNod] = useState(0);
  // Mișcarea pornește doar după prima atingere: prima afișare stă pe loc.
  const [moved, setMoved] = useState(false);
  const [dir, setDir] = useState(1);
  const [out, setOut] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /**
   * Trecerea la alt pas: cel de acum iese în direcția mersului (160 ms), apoi intră cel nou din partea opusă.
   * Bufnița și calea nu ies: rămân pe loc și doar se schimbă.
   */
  function go(next: number) {
    if (next > step && next < 4) forward();
    turn(next >= step ? 1 : -1, () => {
      // Din profil, un nod al căii duce direct la alt pas: profilul se închide la fel ca prin „Gata”.
      if (editing) settle(editing);
      setEditing(null);
      setStep(next);
    });
  }

  /** O intrare în istoric pentru fiecare ecran înainte, ca „înapoi” să aibă unde să ducă (fără alt URL). */
  function forward() {
    window.history.pushState(null, "");
    pushed.current += 1;
  }

  /** Același sistem de mișcare pentru pași și pentru profilul unui om: iese ecranul vechi, intră cel nou. */
  function turn(d: 1 | -1, apply: () => void) {
    clearTimeout(timer.current);
    const swap = () => {
      setReply(null);
      setOut(false);
      apply();
      scroller.current?.scrollTo(0, 0);
    };
    setMoved(true);
    setDir(d);
    if (reducedMotion()) return swap();
    setOut(true);
    timer.current = setTimeout(swap, 160);
  }

  function openMember(i: number | null) {
    const isNew = i === null;
    const index = isNew ? family.membri.length : i;
    forward();
    // Omul nou intră în listă abia când lista a ieșit, ca să nu apară gol în ecranul care pleacă.
    turn(1, () => {
      if (isNew) setFamily((f) => ({ ...f, membri: [...f.membri, {}] }));
      setEditing({ i: index, isNew });
    });
  }

  /** Profilul se curăță la ieșire; un om nou lăsat gol nu rămâne în listă. */
  function settle(e: { i: number; isNew: boolean }) {
    setFamily((f) => {
      const m = cleanMember(f.membri[e.i] ?? {}, f);
      const empty = Object.keys(m).length === 0;
      return { ...f, membri: e.isNew && empty ? f.membri.filter((_, j) => j !== e.i) : f.membri.map((x, j) => (j === e.i ? m : x)) };
    });
  }

  function closeMember() {
    const e = editing;
    if (!e) return;
    turn(-1, () => {
      settle(e);
      setEditing(null);
    });
    setHop((n) => n + 1);
  }

  /** „Gata” și „Sari peste” din profil trec prin istoric, ca și gestul „înapoi”: aceeași intrare se consumă o singură dată. */
  function leaveMember() {
    if (pushed.current > 0) window.history.back();
    else closeMember();
  }

  /** „Scoate din familie”: intrarea profilului se scoate din istoric fără să mai treacă prin `closeMember`. */
  function removeMember(i: number) {
    if (pushed.current > 0) {
      pushed.current -= 1;
      skipPop.current = true;
      window.history.back();
    }
    turn(-1, () => {
      setEditing(null);
      setFamily((f) => ({ ...f, membri: f.membri.filter((_, j) => j !== i) }));
    });
  }

  const updateMember = (i: number, m: Member) => setFamily((f) => ({ ...f, membri: f.membri.map((x, j) => (j === i ? m : x)) }));

  // Gestul „înapoi” al telefonului duce la pasul anterior (sau din profil la listă).
  const pushed = useRef(0);
  const skipPop = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const back = useRef(() => {});
  useEffect(() => {
    back.current = () => (editing ? closeMember() : go(Math.max(0, step - 1)));
  });
  useEffect(() => {
    const onPop = () => {
      if (skipPop.current) return void (skipPop.current = false);
      if (pushed.current === 0) return;
      pushed.current -= 1;
      back.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const { household } = toLegacy(family);
  const result = family;

  /** La ieșire, intrările pașilor se scot din istoric, ca „înapoi” de pe fișă să nu calce pe loc. */
  function close(r: Family) {
    const n = pushed.current;
    pushed.current = 0;
    if (n) window.history.go(-n);
    onClose(r);
  }

  /** Reacția la un răspuns: bifa, saltul, replica, apoi pasul următor după o clipă (`wait`; imediat cu mișcare redusă). */
  function answered(text: string, pose: OwlPose, next: number, wait = 700) {
    setMoved(true);
    setReply({ text, pose });
    setHop((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go(next), reducedMotion() ? 0 : wait);
  }

  /** Predarea spre fișă: ultimul nod se umple, bufnița iese din cadru, apoi tot stratul se stinge în fundalul fișei. */
  function finish() {
    go(4);
    if (reducedMotion()) return close(result);
    timer.current = setTimeout(() => {
      setLeaving(true);
      timer.current = setTimeout(() => close(result), 240);
    }, 760);
  }

  function toggleWater(id: Water) {
    setMoved(true);
    setFamily((f) => ({ ...f, apa: toggled(f.apa, id) }));
    setNod((n) => n + 1);
  }

  /** „Sari peste” lasă întrebarea fără răspuns și merge mai departe; din profil se întoarce la listă. */
  function skip() {
    if (editing) leaveMember();
    else if (step === 3) finish();
    else go(step + 1);
  }

  const current = Math.max(0, step - 1);
  const lastLevel = step === 4 && place ? levelFor(place, household) : null;
  const member = editing ? family.membri[editing.i] : undefined;
  const title = reply?.text ?? (editing && member ? (editing.isNew && !member.nume ? "Cine e?" : `Despre ${memberName(member, editing.i)}`) : TITLES[step]);
  // Familia goală la „Cine e în familie?”, omul însuși în profilul lui (desenul se schimbă cu vârsta).
  const scene = member ? <PersonDrawing kind={figureOf(member)} size={112} /> : step === 3 && family.membri.length === 0 ? <FamilyDrawing size={112} /> : null;
  const sceneKey = member ? figureOf(member) : "familie";
  /** Fiecare bucată a pasului intră cu o întârziere de 40 ms față de cea dinainte. */
  const item = (i: number) => (moved ? { className: "onb-item", style: { "--onb-i": i } as CSSProperties } : { className: "", style: undefined });

  return (
    <Layer leaving={leaving} ref={scroller}>
      <div className="flex min-h-touch justify-end">
        <button type="button" className={`${TEXT_BTN} ${step === 0 || step === 4 ? "invisible" : ""}`} onClick={skip}>
          Sari peste
        </button>
      </div>

      {/* Calea: ascunsă la salut, dar își ține locul, ca bufnița să nu sară când apare. */}
      <nav aria-label="Pași" aria-hidden={step === 0 || undefined} className={`relative h-12 onb-reveal ${step === 0 ? "invisible opacity-0" : ""}`}>
        <PathLine drawn={step > 0} progress={step === 4 ? 1 : current / 3} />
        <ol className="relative h-12">
          {STEPS.map((label, i) => {
            const done = step > 0 && (i < current || (step === 4 && i === 3));
            return (
              <li
                key={label}
                aria-current={i === current && step > 0 && step < 4 ? "step" : undefined}
                className="absolute top-1/2 grid h-touch w-touch -translate-x-1/2 -translate-y-1/2 place-items-center"
                style={{ left: nodeLeft(i) }}
              >
                {done && i < 3 ? (
                  <button type="button" aria-label={`Înapoi la pasul ${i + 1}: ${label}`} onClick={() => go(i + 1)} className="grid h-touch w-touch place-items-center">
                    <DoneDot pop={moved} />
                  </button>
                ) : done ? (
                  lastLevel ? <span className={moved ? "onb-pop" : ""}><LevelShape level={lastLevel} size={24} /></span> : <DoneDot pop={moved} />
                ) : i === current && step > 0 ? (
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
        {step > 0 ? `Pasul ${current + 1} din 4: ${STEPS[current]}` : ""}
      </p>

      {/* Bufnița: montată o singură dată pe tot fluxul, mare la salut, apoi mai mică în același loc. La fișă iese din cadru. */}
      <div
        className={`onb-owl-slot onb-reveal relative mt-4 -ml-3 shrink-0 ${step === 4 ? "translate-y-3 opacity-0" : ""}`}
        style={{ height: step === 0 ? 184 : 116, transitionProperty: "height, opacity, transform" }}
      >
        <Owl pose={step === 0 ? "salut" : step === 4 ? "multumit" : (reply?.pose ?? "asculta")} hop={hop} nod={nod} />
        {/* Desenul mare al întrebării stă pe același sol cu bufnița: ea îl prezintă. */}
        {scene ? (
          <div key={sceneKey} aria-hidden className={`absolute bottom-0 right-0 ${moved ? "onb-fade" : ""}`}>
            {scene}
          </div>
        ) : null}
      </div>

      <div
        key={editing ? `m${editing.i}` : step}
        style={{ "--onb-dir": dir } as CSSProperties}
        className={`flex flex-1 flex-col ${out ? "onb-out" : ""}`}
      >
        {/* Rândul-rezumat își ține locul și gol, ca întrebarea să nu coboare când apare locul. */}
        {step > 0 ? (
          <p {...item(0)} className={`mt-4 min-h-[1.5em] text-[17px] text-fg-muted ${item(0).className}`}>
            {familySummary(family) || null}
          </p>
        ) : null}
        {/* Întrebarea e replica bufniței: după un răspuns, aceeași linie devine ce spune ea. */}
        <h1 {...item(0)} aria-live="polite" className={`${step > 0 ? "mt-1" : "mt-4"} text-[28px] font-bold leading-tight text-balance ${item(0).className}`}>
          <span key={title} className={`block ${reply ? "onb-fade" : ""}`}>
            {title}
          </span>
        </h1>

        {step === 0 ? (
          <div {...item(1)} className={`mt-auto pb-4 pt-8 ${item(1).className}`}>
            <button type="button" className={BTN_PRIMARY} onClick={() => go(1)}>
              Începe
            </button>
          </div>
        ) : null}

        {step === 1 ? (
          <>
            <div {...item(1)} className={`-mx-4 mt-5 h-[200px] bg-raised [&_.expo-credit]:bottom-7 ${item(1).className}`}>
              {/* Aceeași hartă zboară de la țară la loc (900 ms), apoi apare acul. */}
              <ExpoMap variant="plain" center={place?.center ?? ROMANIA} zoom={place ? 11 : COUNTRY_ZOOM} pin={place !== null} className="h-[200px]" />
            </div>
            <div {...item(2)} className={`relative z-10 -mx-4 -mt-5 flex-1 rounded-t-panel bg-panel px-4 pb-6 pt-3 ${item(2).className}`}>
              <PlacePicker
                places={places}
                current={place ?? undefined}
                onPick={(p) => {
                  setFamily((f) => ({ ...f, loc: p }));
                  const line = lineFor(p);
                  // Mai lung decât la ceilalți pași: zborul hărții (900 ms) plus timp de citit replica.
                  answered(line, line.startsWith("Aici nu") ? "nu-stiu" : "multumit", 2, 1800);
                }}
              />
            </div>
          </>
        ) : null}

        {step === 2 && !editing ? (
          <>
            <p {...item(0)} className={`mt-1 text-[17px] text-fg-muted ${item(0).className}`}>
              Puteți alege mai multe.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {WATERS.map(({ id, label }, i) => {
                const on = family.apa.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    disabled={reply !== null}
                    onClick={() => toggleWater(id)}
                    style={item(i + 1).style}
                    className={`relative flex min-h-[148px] flex-col justify-between gap-2 rounded-card p-4 text-left transition-[background-color,color,transform] duration-200 ease-out active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 ${on ? "bg-tint-soft text-primary" : "bg-panel text-fg"} ${item(i + 1).className}`}
                  >
                    <WaterDrawing id={id} size={72} />
                    {on ? (
                      <span className="onb-pop absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-fg">
                        <CheckIcon size={16} weight="bold" aria-hidden />
                      </span>
                    ) : null}
                    <span className="text-[17px] font-semibold leading-snug">{label}</span>
                  </button>
                );
              })}
            </div>
            <div className={FOOTER}>
              <button
                type="button"
                className={BTN_PRIMARY}
                disabled={family.apa.length === 0 || reply !== null}
                onClick={() => (family.apa.includes("fantana") ? answered("Atunci ne uităm întâi la apă.", "multumit", 3) : (setHop((n) => n + 1), go(3)))}
              >
                Mai departe
              </button>
            </div>
          </>
        ) : null}

        {step === 3 && !editing ? (
          <>
            <p {...item(0)} className={`mt-1 text-[17px] text-fg-muted ${item(0).className}`}>
              Adăugați pe fiecare, pe rând. Numele e opțional.
            </p>
            <div {...item(1)} className={`mt-5 ${item(1).className}`}>
              <FamilyList membri={family.membri} onOpen={openMember} />
            </div>
            <div className={FOOTER}>
              <button type="button" className={BTN_PRIMARY} onClick={finish}>
                Arată-mi fișa
              </button>
            </div>
          </>
        ) : null}

        {editing && member ? (
          <MemberProfile
            member={member}
            isNew={editing.isNew}
            house={family}
            places={places}
            footer={FOOTER}
            item={item}
            onChange={(m) => updateMember(editing.i, m)}
            onNod={() => setNod((n) => n + 1)}
            onDone={leaveMember}
            onRemove={() => removeMember(editing.i)}
          />
        ) : null}
      </div>
    </Layer>
  );
}

/** Stratul peste tot ecranul, inclusiv bara de jos. */
function Layer({ leaving, ref, children }: { leaving: boolean; ref: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={ref} className={`fixed inset-0 z-50 overflow-y-auto bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] ${leaving ? "onb-leave" : ""}`}>
      <div className="mx-auto flex min-h-full max-w-lg flex-col px-4">{children}</div>
    </div>
  );
}

/** Poziția nodului `i` din 4, cu primul și ultimul nod la 24 px de margini. */
const nodeLeft = (i: number) => `calc(24px + (100% - 48px) * ${i / 3})`;

function PathLine({ drawn, progress }: { drawn: boolean; progress: number }) {
  // Calea se desenează de la stânga la dreapta când apare (240 ms), apoi se umple până la pasul curent.
  return (
    <div
      aria-hidden
      className={`absolute left-6 right-6 top-1/2 h-[3px] origin-left -translate-y-1/2 bg-primary-line transition-transform duration-[240ms] ease-out motion-reduce:transition-none ${drawn ? "scale-x-100" : "scale-x-0"}`}
    >
      <div className="h-full bg-primary transition-[width] duration-[240ms] ease-out motion-reduce:transition-none" style={{ width: `${progress * 100}%` }} />
    </div>
  );
}

function DoneDot({ pop }: { pop: boolean }) {
  return (
    <span className={`grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-fg ${pop ? "onb-pop" : ""}`}>
      <CheckIcon size={12} weight="bold" aria-hidden />
    </span>
  );
}
