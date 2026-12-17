"use client";

import { CaretDownIcon, CaretRightIcon, CloudSlashIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { MapLayerId } from "@/components/map/expo-map";
import { LevelRow } from "@/components/ui/level";
import { Onboarding, type FlowResult } from "@/components/onboarding/onboarding";
import { Sheet } from "@/components/ui/sheet";
import { BTN_PRIMARY, BTN_SECONDARY, VerdictCard, VerdictSkeleton } from "@/components/ui/verdict-card";
import { fetchAir, formatTime, isAirReading, type AirReading } from "@/lib/air";
import type { Person } from "@/lib/household";
import { gpsFisa, gpsPlace, placeOf, stationLine, teamFisa, type TeamPlace } from "@/lib/places";
import type { Exposure, Household, Place } from "@/lib/types";
// Datele precalculate ale echipei (demo/date.json, copiat în public/data de scripts/copy-maplibre.mjs). Intră în bundle: merg și fără rețea.
import team from "../../../public/data/date.json";
import { GUIDES } from "./guides";
import { PlacePicker } from "./place-picker";

// MapLibre are nevoie de `window`: harta se încarcă doar pe client.
const ExpoMap = dynamic(() => import("@/components/map/expo-map"), { ssr: false });

const TEAM: TeamPlace[] = team.locuri;
const PLACES = TEAM.map(placeOf);
const ROMANIA: [number, number] = [24.97, 45.94];
const LAYER: Partial<Record<Exposure["id"], MapLayerId>> = { apa: "apa", aer: "aer" }; // radonul nu are hartă
const PRECOMPUTED = "Date precalculate, 17.12.2026";
const LOC_KEY = "expozom.loc";
const FISA_KEY = "expozom.fisa";
const NO_ANSWERS: Household = { fantana: null, vulnerabil: null };
const LINK = "inline-flex min-h-touch items-center px-3 text-[17px] font-semibold text-primary";

type Saved = { place: Place; household: Household; people: Person[] };
/** Aerul live, doar pentru „Unde sunt acum”. `key` = coordonatele citite, ca o citire veche să nu treacă drept a locului nou. */
type Air = { key: string; status: "loading" | "failed" } | { key: string; status: "live" | "cached"; reading: AirReading };
type Open = { kind: "loc" } | { kind: "surse" } | { kind: "why"; id: Exposure["id"] } | { kind: "ghid"; guide: keyof typeof GUIDES; title: string } | null;

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Mod privat sau spațiu plin: aplicația merge mai departe, doar nu ține minte.
  }
}

/** Ce e în localStorage poate fi orice: păstrăm doar un loc cunoscut și răspunsuri da/nu. */
function restore(value: unknown): Saved | null {
  const v = value as { placeId?: unknown; center?: unknown; household?: Record<string, unknown>; people?: unknown } | null;
  const c = v?.center;
  const place =
    PLACES.find((p) => p.id === v?.placeId) ??
    (v?.placeId === "gps" && Array.isArray(c) && c.length === 2 && c.every(Number.isFinite) ? gpsPlace([c[0], c[1]]) : null);
  if (!place) return null;
  const answer = (x: unknown) => (typeof x === "boolean" ? x : null);
  const people = Array.isArray(v?.people) ? v.people.filter((x): x is Person => x === "bebelus" || x === "gravida" || x === "astm") : [];
  return { place, household: { fantana: answer(v?.household?.fantana), vulnerabil: answer(v?.household?.vulnerabil) }, people };
}

/** Ecranul „Locul meu” (INTERFATA.md §4): harta sus, verdictul, apoi fișa. Fără scor general. */
export function LocScreen() {
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined);
  const [air, setAir] = useState<Air>({ key: "", status: "loading" });
  const [open, setOpen] = useState<Open>(null);
  const [message, setMessage] = useState("");
  /** Pasul primei deschideri, sau null când e închisă. */
  const [flow, setFlow] = useState<number | null>(null);
  const place = saved?.place;

  // localStorage se citește după montare, ca serverul și clientul să deseneze la fel prima dată.
  useEffect(() => {
    const restored = restore(read(LOC_KEY));
    setSaved(restored);
    if (!restored) setFlow(0); // prima deschidere
  }, []);

  useEffect(() => {
    if (place?.id !== "gps") return;
    let alive = true;
    const key = String(place.center);
    fetchAir(place.center).then(
      (reading) => {
        if (!alive) return;
        setAir({ key, status: "live", reading });
        write(FISA_KEY, { key, reading });
      },
      () => {
        if (!alive) return;
        // Fără rețea: ultima fișă a aceluiași loc, cu data ei (§7). Altfel aerul rămâne necunoscut.
        const last = read(FISA_KEY) as { key?: unknown; reading?: unknown } | null;
        setAir(last?.key === key && isAirReading(last.reading) ? { key, status: "cached", reading: last.reading } : { key, status: "failed" });
      },
    );
    return () => {
      alive = false;
    };
  }, [place]);

  function save(next: Saved) {
    setSaved(next);
    write(LOC_KEY, { placeId: next.place.id, center: next.place.center, household: next.household, people: next.people });
  }

  function pick(next: Place) {
    save({ place: next, household: saved?.household ?? NO_ANSWERS, people: saved?.people ?? [] });
    setOpen(null);
    setMessage("");
  }

  const flowEl =
    flow === null ? null : (
      <Onboarding
        places={PLACES}
        startStep={flow}
        initial={{ place: saved?.place ?? null, household: saved?.household ?? NO_ANSWERS, people: saved?.people ?? [] }}
        lineFor={(pl) => stationLine(TEAM.find((t) => t.id === pl.id))}
        levelFor={(pl, h) => (pl.id === "gps" ? null : teamFisa(TEAM.find((t) => t.id === pl.id) ?? TEAM[0], h).verdict.level)}
        onClose={(r: FlowResult) => {
          if (r.place) save({ place: r.place, household: r.household, people: r.people });
          setFlow(null);
        }}
      />
    );

  if (saved === undefined) {
    return (
      <>
        <div className="-mx-4 -mt-4 h-[300px] bg-raised" />
        <div className="relative z-10 -mt-10 rounded-card shadow-float">
          <VerdictSkeleton />
        </div>
      </>
    );
  }

  // Prima deschidere (§5): întâi „Unde locuiești?”, fără cont. Sub calea deschisă nu desenăm nimic (ar fi a doua hartă).
  if (!saved) {
    if (flowEl) return flowEl;
    return (
      <>
        <Hero center={ROMANIA} zoom={5.3} />
        <section className="relative z-10 -mt-10 rounded-card bg-panel p-5 shadow-float">
          <h1 className="text-[22px] font-bold leading-tight">Unde locuiești?</h1>
          <p className="mt-1 text-fg-muted">Îți arătăm imediat apa și aerul de acolo, fără cont.</p>
          <div className="mt-3">
            <PlacePicker places={PLACES} onPick={pick} />
          </div>
        </section>
        {flowEl}
      </>
    );
  }

  const { household } = saved;
  const p = saved.place;
  const isGps = p.id === "gps";
  const airNow: Air = air.key === String(p.center) ? air : { key: "", status: "loading" };
  const loading = isGps && airNow.status === "loading";
  const reading = "reading" in airNow ? airNow.reading : null;
  const fisa = isGps
    ? gpsFisa(p.center, reading, airNow.status === "live", household)
    : teamFisa(TEAM.find((t) => t.id === p.id) ?? TEAM[0], household);
  const cta = fisa.cta;
  const question =
    household.fantana === null
      ? { key: "fantana" as const, text: "Ai fântână?" }
      : household.vulnerabil === null
        ? { key: "vulnerabil" as const, text: "E un bebeluș, o gravidă sau un astmatic în casă?" }
        : null;

  async function share() {
    const text = `${fisa.verdict.title} (${isGps ? "locul meu" : p.name}). ${fisa.verdict.action}${isGps ? "" : ` ${PRECOMPUTED}.`}`;
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Expozom", text, url });
        return setMessage("Gata, ai trimis fișa.");
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") return; // omul a închis fereastra de trimitere
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMessage("Am copiat textul și linkul. Lipește-le unde vrei să le trimiți.");
    } catch {
      setMessage("Nu am putut trimite. Copiază linkul din bara de adrese.");
    }
  }

  function sheetContent(): { title: string; body: ReactNode } | null {
    if (!open) return null;
    if (open.kind === "loc") return { title: "Alege locul", body: <PlacePicker places={PLACES} current={p} onPick={pick} /> };
    if (open.kind === "ghid") {
      return {
        title: open.title,
        body: (
          <>
            <ul className="list-disc space-y-3 pl-5 text-[17px]">
              {GUIDES[open.guide].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-5 text-fg-muted">Sfaturi generale, nu un diagnostic.</p>
          </>
        ),
      };
    }
    if (open.kind === "surse") {
      return {
        title: "Surse",
        body: (
          <>
            <ul className="divide-y divide-line">
              {fisa.rows.map((e) => (
                <li key={e.id} className="py-4 first:pt-0">
                  <h3 className="font-semibold">{e.label}</h3>
                  <Facts exposure={e} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-fg-muted">
              Datele despre aer vin de la{" "}
              <a href="https://open-meteo.com/" className="font-semibold text-primary underline">
                Open-Meteo.com
              </a>{" "}
              (CC BY 4.0), din modelul european CAMS.
            </p>
          </>
        ),
      };
    }
    const e = fisa.rows.find((r) => r.id === open.id) ?? fisa.rows[0];
    const layer = LAYER[e.id];
    return {
      title: `${e.label}: de ce?`,
      body: (
        <div className="space-y-3 text-[17px] tabular-nums">
          {e.id === fisa.layer && fisa.deCe ? <p>{fisa.deCe}</p> : null}
          <p>{e.why}</p>
          {layer ? (
            <div className="h-64 overflow-hidden rounded-card bg-raised">
              <ExpoMap center={p.center} zoom={p.zoom} initialLayer={layer} className="h-64" />
            </div>
          ) : null}
          <Facts exposure={e} />
        </div>
      ),
    };
  }
  const sheet = sheetContent();

  return (
    <>
      <Hero center={p.center} zoom={p.zoom} layer={LAYER[fisa.layer]} showMap={!loading}>
        <button
          type="button"
          onClick={() => setOpen({ kind: "loc" })}
          aria-haspopup="dialog"
          aria-label={`Schimbă locul. Acum: ${p.name}`}
          className="glass absolute left-4 top-[calc(env(safe-area-inset-top)_+_12px)] z-10 inline-flex min-h-touch max-w-[calc(100%_-_2rem)] items-center gap-1.5 rounded-control px-3.5 text-[20px] font-bold"
        >
          <span className="truncate">{p.name}</span>
          <CaretDownIcon size={18} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
        </button>
      </Hero>

      <h1 className="sr-only">Locul meu: {p.name}</h1>

      <div className="relative z-10 -mt-10 space-y-3">
        {airNow.status === "cached" ? (
          <p role="status" className="flex items-start gap-2 rounded-card bg-panel px-4 py-3 font-medium tabular-nums shadow-float">
            <CloudSlashIcon size={22} aria-hidden className="mt-0.5 shrink-0 text-fg-muted" />
            <span>Ultima fișă, din {formatTime(airNow.reading.time)}. Nu e actuală: nu am putut citi aerul acum.</span>
          </p>
        ) : null}
        {/* Verdictul plutește peste marginea hărții: doar el primește umbra. */}
        <div className="rounded-card shadow-float">
          {loading ? (
            <VerdictSkeleton />
          ) : (
            <VerdictCard
              key={`${p.id}:${String(p.center)}:${fisa.layer}`}
              verdict={fisa.verdict}
              cta={
                cta ? (
                  <button
                    type="button"
                    className={BTN_PRIMARY}
                    aria-haspopup="dialog"
                    onClick={() => setOpen(cta.opens === "de-ce" ? { kind: "why", id: fisa.layer } : { kind: "ghid", guide: cta.opens, title: cta.label })}
                  >
                    {cta.label}
                  </button>
                ) : undefined
              }
            />
          )}
        </div>
      </div>

      {loading ? null : (
        <>
          {/* Întrebările vin abia după rezultat, sub card, una câte una (§5). */}
          {question ? (
            <Question key={question.key} text={question.text} onAnswer={(yes) => save({ ...saved, household: { ...household, [question.key]: yes } })} />
          ) : null}

          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-card bg-panel" aria-label="Fișa locului">
            {fisa.rows.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpen({ kind: "why", id: e.id })}
                  className="flex w-full items-center gap-2 px-4 text-left active:bg-raised"
                >
                  <LevelRow label={e.label} level={e.level} certainty={e.certainty} />
                  <CaretRightIcon size={18} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-2 flex justify-center gap-2">
            <button type="button" className={LINK} aria-haspopup="dialog" onClick={() => setOpen({ kind: "why", id: fisa.layer })}>
              De ce?
            </button>
            <button type="button" className={LINK} aria-haspopup="dialog" onClick={() => setOpen({ kind: "surse" })}>
              Surse
            </button>
            <button type="button" className={LINK} onClick={share}>
              Trimite
            </button>
          </div>
          <p role="status" className="text-center font-medium">
            {message}
          </p>

          {isGps ? null : <p className="mt-4 text-center tabular-nums text-fg-muted">{PRECOMPUTED}</p>}
          {household.fantana !== null || household.vulnerabil !== null ? (
            <div className="text-center">
              <button type="button" className={LINK} onClick={() => setFlow(1)}>
                Schimbă răspunsurile
              </button>
            </div>
          ) : null}
        </>
      )}

      <Sheet open={sheet !== null} onClose={() => setOpen(null)} title={sheet?.title ?? ""}>
        {sheet?.body}
      </Sheet>
      {flowEl}
    </>
  );
}

/** Harta pe toată lățimea, sus; controalele plutesc peste ea. */
function Hero({ center, zoom, layer, showMap = true, children }: { center: [number, number]; zoom: number; layer?: MapLayerId; showMap?: boolean; children?: ReactNode }) {
  return (
    <div className="relative -mx-4 -mt-4 h-[300px] bg-raised">
      {/* `key`: alt loc sau alt strat cere o hartă nouă, fiindcă centrul și stratul sunt doar inițiale. */}
      {showMap ? <ExpoMap key={`${center}:${layer}`} variant="hero" center={center} zoom={zoom} initialLayer={layer} className="h-[300px]" /> : null}
      {children}
    </div>
  );
}

function Question({ text, onAnswer }: { text: string; onAnswer: (yes: boolean) => void }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="mt-4 rounded-card bg-panel p-4">
      <p id={id} className="text-lg font-semibold">
        {text}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" className={BTN_SECONDARY} onClick={() => onAnswer(true)}>
          Da
        </button>
        <button type="button" className={BTN_SECONDARY} onClick={() => onAnswer(false)}>
          Nu
        </button>
      </div>
    </div>
  );
}

/** Datele unui rând, pe câte două linii: sursa, când și cât de sigur. Ce lipsește nu se afișează. */
function Facts({ exposure: e }: { exposure: Exposure }) {
  return (
    <dl className="mt-2 space-y-2 tabular-nums">
      <div>
        <dt className="text-fg-muted">Sursa</dt>
        <dd>{e.source}</dd>
      </div>
      {e.asOf ? (
        <div>
          <dt className="text-fg-muted">Când</dt>
          <dd>{e.asOf}</dd>
        </div>
      ) : null}
      {e.certainty ? (
        <div>
          <dt className="text-fg-muted">Certitudine</dt>
          <dd>{e.certainty}</dd>
        </div>
      ) : null}
    </dl>
  );
}
