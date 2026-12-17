"use client";

import { ArrowLeftIcon, ArrowsOutIcon, CaretDownIcon, CaretRightIcon, CaretUpIcon, CloudSlashIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { MapLayerId } from "@/components/map/expo-map";
import { LevelRow } from "@/components/ui/level";
import { Onboarding, type FlowResult } from "@/components/onboarding/onboarding";
import { MascotPeek } from "@/components/ui/mascot";
import { Sheet } from "@/components/ui/sheet";
import { BTN_PRIMARY, VerdictCard, VerdictSkeleton } from "@/components/ui/verdict-card";
import { fetchAir, formatTime, isAirReading, type AirReading } from "@/lib/air";
import { householdSummary, type Person } from "@/lib/household";
import { gpsFisa, gpsPlace, layerValue, placeOf, stationLine, teamFisa, type TeamPlace } from "@/lib/places";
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
const LINK = "inline-flex min-h-touch items-center rounded-control px-3 text-[17px] font-semibold text-primary active:bg-tint-soft";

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
export function LocScreen({ industry = false }: { industry?: boolean }) {
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined);
  const [air, setAir] = useState<Air>({ key: "", status: "loading" });
  const [open, setOpen] = useState<Open>(null);
  const [message, setMessage] = useState("");
  /** Pasul primei deschideri, sau null când e închisă. */
  const [flow, setFlow] = useState<number | null>(null);
  /** Harta pe tot ecranul (Figma, pagina Hartă). „Înapoi”, din buton sau din gestul telefonului, o închide. */
  const [fullMap, setFullMap] = useState(false);
  /** Harta micșorată la o fâșie, ca fișa de dedesubt să se vadă fără derulare. Ținută minte lângă loc. */
  const [small, setSmall] = useState(false);
  /** Crește după alegerea unui loc: pagina aterizează pe verdict (răspunsul), nu pe hartă. */
  const [land, setLand] = useState(0);
  const verdictRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!land) return;
    // După prima deschidere, istoricul pașilor se derulează înapoi (popstate, asincron) și routerul repune pagina sus:
    // aterizăm după el. scroll-margin-bottom ține cardul întreg deasupra barei de jos pe ecranele scurte.
    const id = setTimeout(() => {
      window.scrollTo(0, 0);
      verdictRef.current?.scrollIntoView({ block: "nearest" });
      verdictRef.current?.focus({ preventScroll: true });
    }, 200);
    return () => clearTimeout(id);
  }, [land]);
  useEffect(() => {
    if (!fullMap) return;
    window.history.pushState(null, "");
    const back = () => setFullMap(false);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [fullMap]);
  const place = saved?.place;

  // localStorage se citește după montare, ca serverul și clientul să deseneze la fel prima dată.
  useEffect(() => {
    const stored = read(LOC_KEY);
    const restored = restore(stored);
    setSaved(restored);
    setSmall((stored as { map?: unknown } | null)?.map === "mica");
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

  function save(next: Saved, map = small) {
    setSaved(next);
    write(LOC_KEY, { placeId: next.place.id, center: next.place.center, household: next.household, people: next.people, map: map ? "mica" : "normala" });
  }

  function resize() {
    window.scrollTo(0, 0); // the strip and the card under it stay in view, whatever the scroll was
    setSmall(!small);
    if (saved) save(saved, !small);
  }

  function pick(next: Place) {
    save({ place: next, household: saved?.household ?? NO_ANSWERS, people: saved?.people ?? [] });
    setOpen(null);
    setMessage("");
    setLand((n) => n + 1);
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
          if (r.place) setLand((n) => n + 1);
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
  const team = TEAM.find((t) => t.id === p.id);
  const hasAnswers = household.fantana !== null || household.vulnerabil !== null;
  const answer = (key: keyof Household, yes: boolean) => save({ ...saved, household: { ...household, [key]: yes } });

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
            <ul className="space-y-5">
              {fisa.rows.map((e) => (
                <li key={e.id}>
                  <h3 className="mb-2 font-semibold">{e.label}</h3>
                  <Facts exposure={e} value={layerValue(team, e.id)} />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-fg-muted">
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
    // Figma 22:338: o propoziție, harta mică cu acul, apoi rândurile de date.
    const e = fisa.rows.find((r) => r.id === open.id) ?? fisa.rows[0];
    const main = e.id === fisa.layer;
    return {
      title: main ? "De ce?" : `${e.label}: de ce?`,
      body: (
        <div className="space-y-4 text-[17px] tabular-nums">
          <p>{main && fisa.deCe ? fisa.deCe : e.why}</p>
          <ExpoMap variant="plain" center={p.center} zoom={p.zoom + 1} className="h-48 rounded-control" />
          <Facts exposure={e} value={layerValue(team, e.id)} />
        </div>
      ),
    };
  }
  const sheet = sheetContent();

  return (
    <>
      <Hero center={p.center} zoom={p.zoom} layer={LAYER[fisa.layer]} showMap={!loading} industry={industry} small={small}>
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
        {loading ? null : (
          // Pe marginea de jos a hărții, deasupra cardului (care acoperă ultimii 40 px).
          <button
            type="button"
            aria-label={small ? "Mărește harta" : "Micșorează harta"}
            aria-expanded={!small}
            onClick={resize}
            className="glass absolute bottom-[44px] left-1/2 z-10 grid h-touch w-touch -translate-x-1/2 place-items-center rounded-control text-fg"
          >
            {small ? <CaretDownIcon size={22} weight="bold" aria-hidden /> : <CaretUpIcon size={22} weight="bold" aria-hidden />}
          </button>
        )}
        {loading || small ? null : (
          <button
            type="button"
            aria-label="Deschide harta pe tot ecranul"
            onClick={() => setFullMap(true)}
            className="glass absolute right-3 top-[68px] z-10 grid h-touch w-touch place-items-center rounded-control text-fg"
          >
            <ArrowsOutIcon size={22} aria-hidden />
          </button>
        )}
      </Hero>

      <h1 className="sr-only">Locul meu: {p.name}</h1>

      {/* Cu răspunsuri, fundalul paginii urcă peste hartă cu rândul-rezumat; cardul nu mai plutește, deci fără umbră. */}
      <div className={hasAnswers ? "relative z-10 -mx-4 -mt-10 space-y-2 rounded-t-panel bg-bg px-4 pt-1" : "relative z-10 -mt-10 space-y-3"}>
        {hasAnswers ? (
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 leading-snug text-fg-muted">{householdSummary(p.name, household, saved.people)}</p>
            <button type="button" className={`${LINK} -mr-3`} onClick={() => setFlow(2)}>
              Schimbă
            </button>
          </div>
        ) : null}
        {airNow.status === "cached" ? (
          <p role="status" className="flex items-start gap-2 rounded-card bg-panel px-4 py-3 font-medium tabular-nums shadow-float">
            <CloudSlashIcon size={22} aria-hidden className="mt-0.5 shrink-0 text-fg-muted" />
            <span>Ultima fișă, din {formatTime(airNow.reading.time)}. Nu e actuală: nu am putut citi aerul acum.</span>
          </p>
        ) : null}
        {/* Verdictul plutește peste marginea hărții: doar el primește umbra. */}
        <div ref={verdictRef} tabIndex={-1} className={`scroll-mb-[140px] outline-none ${hasAnswers ? "" : "rounded-card shadow-float"}`}>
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
            >
              <div className="-mx-3 -my-2 flex flex-wrap gap-x-2">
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
              <p role="status" className="font-medium empty:hidden">
                {message}
              </p>
            </VerdictCard>
          )}
        </div>
      </div>

      {loading ? null : (
        <>
          {/* Întrebările vin abia după rezultat, sub card (§5); le vede cine a sărit peste prima deschidere. */}
          {household.fantana === null || household.vulnerabil === null ? (
            <section aria-label="Două întrebări" className="relative mt-14 rounded-card bg-panel px-4 pb-1 pt-4">
              <MascotPeek />
              <p className="text-fg-muted">Două răspunsuri și fișa devine a ta.</p>
              <ul className="divide-y divide-line">
                <Question text="Ai fântână?" value={household.fantana} onAnswer={(yes) => answer("fantana", yes)} />
                <Question text="Ai acasă un bebeluș, o gravidă sau pe cineva cu astm?" value={household.vulnerabil} onAnswer={(yes) => answer("vulnerabil", yes)} />
              </ul>
            </section>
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

          {isGps ? null : <p className="mt-4 text-center tabular-nums text-fg-muted">{PRECOMPUTED}</p>}
        </>
      )}

      {fullMap ? (
        <div role="dialog" aria-modal="true" aria-label={`Harta: ${p.name}`} className="fixed inset-0 z-50 flex flex-col bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-1 px-2 py-1">
            <button type="button" aria-label="Înapoi" onClick={() => window.history.back()} className="grid h-touch w-touch shrink-0 place-items-center rounded-control active:bg-raised">
              <ArrowLeftIcon size={24} aria-hidden />
            </button>
            <h2 className="truncate text-[20px] font-bold">{p.name}</h2>
          </div>
          <ExpoMap variant="embedded" center={p.center} zoom={p.zoom} initialLayer={LAYER[fisa.layer]} industry={industry} className="min-h-0 flex-1" />
        </div>
      ) : null}

      <Sheet open={sheet !== null} onClose={() => setOpen(null)} title={sheet?.title ?? ""}>
        {sheet?.body}
      </Sheet>
      {flowEl}
    </>
  );
}

/** Harta pe toată lățimea, sus; controalele plutesc peste ea. */
function Hero({
  center,
  zoom,
  layer,
  showMap = true,
  industry,
  small = false,
  children,
}: {
  center: [number, number];
  zoom: number;
  layer?: MapLayerId;
  showMap?: boolean;
  industry?: boolean;
  /** Fâșia de 128 px vizibili (plus zona de sus a telefonului): pastila locului rămâne, controalele hărții se ascund. */
  small?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`relative -mx-4 -mt-4 bg-raised transition-[height] duration-[240ms] ease-out motion-reduce:transition-none ${
        small ? "h-[calc(168px+env(safe-area-inset-top))]" : "h-[300px]"
      }`}
    >
      {/* `key`: alt loc sau alt strat cere o hartă nouă, fiindcă centrul și stratul sunt doar inițiale. */}
      {showMap ? <ExpoMap key={`${center}:${layer}`} variant="hero" center={center} zoom={zoom} initialLayer={layer} industry={industry} compact={small} className="h-full" /> : null}
      {children}
    </div>
  );
}

/** Un rând: întrebarea la stânga, un control cu două segmente la dreapta (Figma › Segment 12:29). */
function Question({ text, value, onAnswer }: { text: string; value: boolean | null; onAnswer: (yes: boolean) => void }) {
  const id = useId();
  return (
    <li role="group" aria-labelledby={id} className="flex items-center gap-4 py-3">
      <p id={id} className="flex-1 text-[17px] font-semibold leading-snug">
        {text}
      </p>
      <div className="flex shrink-0 rounded-control bg-raised p-0.5">
        {[true, false].map((yes) => (
          <button
            key={String(yes)}
            type="button"
            aria-pressed={value === yes}
            onClick={() => onAnswer(yes)}
            className={`h-12 w-14 rounded-[12px] text-[17px] font-semibold transition-colors duration-100 ${value === yes ? "bg-panel text-primary" : "text-fg active:bg-fg/5"}`}
          >
            {yes ? "Da" : "Nu"}
          </button>
        ))}
      </div>
    </li>
  );
}

/** Datele unui rând, ca tabel cu două coloane (Figma 22:338). Ce lipsește nu se afișează. */
function Facts({ exposure: e, value }: { exposure: Exposure; value: string | null }) {
  const rows = [
    ["Sursa", e.source],
    ["Valoarea", value],
    ["Perioada", e.asOf],
    ["Certitudine", e.certainty],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <dl className="divide-y divide-line rounded-control bg-raised px-4 tabular-nums">
      {rows.map(([label, text]) => (
        <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-3">
          <dt className="text-fg-muted">{label}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
