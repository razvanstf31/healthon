"use client";

import { ArrowLeftIcon, ArrowsOutIcon, CaretDownIcon, CaretRightIcon, CloudSlashIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { MapLayerId } from "@/components/map/expo-map";
import { LevelRow } from "@/components/ui/level";
import { WaterDrawing } from "@/components/onboarding/drawings";
import { Tick } from "@/components/onboarding/family-steps";
import { Onboarding } from "@/components/onboarding/onboarding";
import { MascotPeek } from "@/components/ui/mascot";
import { Sheet } from "@/components/ui/sheet";
import { BTN_PRIMARY, VerdictCard, VerdictSkeleton } from "@/components/ui/verdict-card";
import { fetchAir, formatTime, isAirReading, type AirReading } from "@/lib/air";
import { atHome, demoFamily, FAMILY_KEY, fromLegacy, homeSummary, readFamily, toggleWater, toLegacy, WATERS, type Family } from "@/lib/family";
import type { Person } from "@/lib/household";
import { gpsFisa, gpsPlace, layerValue, placeOf, stationLine, teamFisa, UNKNOWN, type TeamPlace } from "@/lib/places";
import type { Exposure, Household, Place } from "@/lib/types";
// Datele precalculate ale echipei (demo/date.json, copiat în public/data de scripts/copy-maplibre.mjs). Intră în bundle: merg și fără rețea.
import team from "../../../public/data/date.json";
import { Dock } from "./dock";
import { GUIDES } from "./guides";
import { PlacePicker } from "./place-picker";

// MapLibre are nevoie de `window`: harta se încarcă doar pe client.
const ExpoMap = dynamic(() => import("@/components/map/expo-map"), { ssr: false });

const TEAM: TeamPlace[] = team.locuri;
const PLACES = TEAM.map(placeOf);
const ROMANIA: [number, number] = [24.97, 45.94];
const LAYER: Partial<Record<Exposure["id"], MapLayerId>> = { apa: "apa", aer: "aer" }; // radonul nu are hartă
const PRECOMPUTED = "Date precalculate, 17.12.2026";
/** Unde ținea „Locul meu” locul și cele două răspunsuri înainte de familie: se citește o dată, ca să le mute în familie. */
const LOC_KEY = "expozom.loc";
const FISA_KEY = "expozom.fisa";
const NO_FAMILY: Family = { loc: null, apa: [], membri: [] };
const LINK = "inline-flex min-h-touch items-center rounded-control px-3 text-[17px] font-semibold text-primary active:bg-tint-soft";

type Legacy = { place: Place; household: Household; people: Person[] };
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
function restore(value: unknown): Legacy | null {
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

/** Familia salvată; altfel cea mutată din răspunsurile vechi ale fișei; altfel nimic (prima deschidere). */
function load(): Family | null {
  const family = readFamily(read(FAMILY_KEY));
  if (family) return family;
  const legacy = restore(read(LOC_KEY));
  return legacy ? fromLegacy(legacy.place, legacy.household, legacy.people) : null;
}

/** Ecranul „Locul meu” (INTERFATA.md §4): harta sus, verdictul, apoi fișa. Fără scor general. */
export function LocScreen({ industry = false }: { industry?: boolean }) {
  /** Familia, sursa unică a locului și a apei; `undefined` până la citire, `null` la prima deschidere. */
  const [family, setFamily] = useState<Family | null | undefined>(undefined);
  /** Apa s-a bifat din cardul de întrebări: cardul rămâne, ca să se poată alege mai multe. */
  const [touched, setTouched] = useState(false);
  const [air, setAir] = useState<Air>({ key: "", status: "loading" });
  const [open, setOpen] = useState<Open>(null);
  const [message, setMessage] = useState("");
  /** Pasul primei deschideri, sau null când e închisă. */
  const [flow, setFlow] = useState<number | null>(null);
  /** Harta pe tot ecranul (Figma, pagina Hartă). „Înapoi”, din buton sau din gestul telefonului, o închide. */
  const [fullMap, setFullMap] = useState(false);
  /** Oprirea panoului de peste hartă: 0 sus (toată fișa), 1 mijloc, 2 jos (mai toată harta). */
  const [stop, setStop] = useState(1);
  /** Marginea de sus a panoului așezat: harta ține locul centrat deasupra ei. */
  const [dockY, setDockY] = useState<number | null>(null);
  /** Crește după alegerea unui loc: pagina aterizează pe verdict (răspunsul), nu pe hartă. */
  const [land, setLand] = useState(0);
  const verdictRef = useRef<HTMLDivElement>(null);
  // Jos, din panou rămâne titlul verdictului (sau scheletul lui).
  const peek = useCallback(() => verdictRef.current?.querySelector("h1, h2") ?? verdictRef.current ?? null, []);
  useEffect(() => {
    if (!land) return;
    // După prima deschidere, istoricul pașilor se derulează înapoi (popstate, asincron) și routerul repune pagina sus:
    // aterizăm după el, cu panoul la mijloc, deci verdictul și harta locului deodată.
    const id = setTimeout(() => {
      window.scrollTo(0, 0);
      setStop(1);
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
  const place = family?.loc;

  // localStorage se citește după montare, ca serverul și clientul să deseneze la fel prima dată.
  useEffect(() => {
    // Pentru scenă: /?demo pornește fluxul cu familia inventată gata completată (persoane fictive). Parametrul se scoate
    // din adresă, ca o reîncărcare să păstreze ce s-a schimbat în flux.
    // Familia de demo se scrie întâi, ca o a doua rulare a efectului (fără parametru) s-o citească tot pe ea.
    const demo = new URLSearchParams(window.location.search).has("demo");
    if (demo) {
      write(FAMILY_KEY, demoFamily(PLACES));
      window.history.replaceState(null, "", window.location.pathname);
    }
    const stored = load();
    setFamily(stored);
    if (!stored || demo) setFlow(0); // prima deschidere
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

  function save(next: Family) {
    setFamily(next);
    write(FAMILY_KEY, next);
  }

  /** Alt loc pe „Locul meu” e locul casei; cine are alt loc al lui îl păstrează. */
  function pick(next: Place) {
    save({ ...(family ?? NO_FAMILY), loc: next });
    setOpen(null);
    setMessage("");
    setLand((n) => n + 1);
  }

  const flowEl =
    flow === null ? null : (
      <Onboarding
        places={PLACES}
        startStep={flow}
        initial={family ?? null}
        lineFor={(pl) => stationLine(TEAM.find((t) => t.id === pl.id))}
        levelFor={(pl, h) => {
          const t = TEAM.find((x) => x.id === pl.id);
          return t ? teamFisa(t, h).verdict.level : null; // GPS sau loc fără date: fără nivel, nu al altui loc
        }}
        onClose={(next) => {
          // Și fără loc familia se ține minte: la revenire nu mai pornește prima deschidere.
          save(next);
          setFlow(null);
          if (next.loc) setLand((n) => n + 1);
        }}
      />
    );

  if (family === undefined) {
    return (
      <Stage>
        <Hero center={ROMANIA} zoom={5.3} showMap={false} />
        <Dock stop={1} onStop={() => {}} peek={peek}>
          <div ref={verdictRef}>
            <VerdictSkeleton />
          </div>
        </Dock>
      </Stage>
    );
  }

  // Prima deschidere (§5): întâi „Unde locuiești?”, fără cont. Sub calea deschisă nu desenăm nimic (ar fi a doua hartă).
  // Fără loc (sărit în flux) rămâne aceeași întrebare, în panou.
  if (!family?.loc) {
    if (flowEl) return flowEl;
    return (
      <Stage>
        <Hero center={ROMANIA} zoom={5.3} inset={dockY} compact={stop === 0} />
        <Dock stop={stop} onStop={setStop} onSettle={setDockY} peek={peek}>
          <section ref={verdictRef} className="rounded-card bg-panel p-5">
            <h1 className="text-[22px] font-bold leading-tight">Unde locuiți?</h1>
            <p className="mt-1 text-fg-muted">Îți arătăm imediat apa și aerul de acolo, fără cont.</p>
            <div className="mt-3">
              <PlacePicker places={PLACES} onPick={pick} />
            </div>
          </section>
        </Dock>
      </Stage>
    );
  }

  const p = family.loc;
  // Sfaturile vorbesc despre cine stă aici, cu apa fiecăruia (un astmatic din alt oraș nu schimbă fișa de aici).
  const { household } = toLegacy(atHome(family));
  const isGps = p.id === "gps";
  const team = TEAM.find((t) => t.id === p.id);
  const airNow: Air = air.key === String(p.center) ? air : { key: "", status: "loading" };
  const loading = isGps && airNow.status === "loading";
  const reading = "reading" in airNow ? airNow.reading : null;
  // Un loc fără fișa echipei nu primește datele altui loc: „Nu avem date”, fără nivel.
  const fisa = isGps ? gpsFisa(p.center, reading, airNow.status === "live", household) : team ? teamFisa(team, household) : null;
  const cta = fisa?.cta;
  const layer = fisa ? LAYER[fisa.layer] : undefined;
  const hasAnswers = family.apa.length > 0 || family.membri.length > 0;
  // Bufnița doar lângă un verdict liniștit; la „Nu avem date” nu e nimic de liniștit.
  const calm = fisa?.verdict.level === "scazut" || fisa?.verdict.level === "necunoscut";
  const asking = touched || family.apa.length === 0 || family.membri.length === 0;
  const tapWater = (id: (typeof WATERS)[number]["id"]) => {
    setTouched(true);
    save({ ...family, apa: toggleWater(family.apa, id) });
  };

  async function share() {
    if (!fisa) return;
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
    if (!fisa) return null;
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
      <Stage>
        <Hero center={p.center} zoom={p.zoom} layer={layer} showMap={!loading} industry={industry} inset={dockY} compact={stop === 0}>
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
          {loading || stop === 0 ? null : (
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

        {/* Fundalul paginii urcă peste hartă ca un panou tras cu degetul; antetul (mânerul și rezumatul) rămâne sus mereu. */}
        <Dock
          stop={stop}
          onStop={setStop}
          onSettle={setDockY}
          peek={peek}
          header={
            hasAnswers ? (
              <div className="flex items-center gap-2 pb-2">
                <p className="min-w-0 flex-1 leading-snug text-fg-muted">{homeSummary(family)}</p>
                <button type="button" className={`${LINK} -mr-3`} onClick={() => setFlow(2)}>
                  Schimbă
                </button>
              </div>
            ) : null
          }
        >
          <h1 className="sr-only">Locul meu: {p.name}</h1>
          <div className="space-y-3">
            {airNow.status === "cached" ? (
              <p role="status" className="flex items-start gap-2 rounded-card bg-panel px-4 py-3 font-medium tabular-nums">
                <CloudSlashIcon size={22} aria-hidden className="mt-0.5 shrink-0 text-fg-muted" />
                <span>Ultima fișă, din {formatTime(airNow.reading.time)}. Nu e actuală: nu am putut citi aerul acum.</span>
              </p>
            ) : null}
            <div ref={verdictRef} tabIndex={-1} className="outline-none">
              {loading ? (
                <VerdictSkeleton />
              ) : fisa ? (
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
              ) : (
                <section className="rounded-card bg-panel p-5">
                  <h2 className="text-[22px] font-bold leading-[1.22]">Nu avem date</h2>
                  <p className="mt-2 text-[17px] leading-snug text-fg-muted">{UNKNOWN}</p>
                  <button type="button" className={`${BTN_PRIMARY} mt-4`} aria-haspopup="dialog" onClick={() => setOpen({ kind: "loc" })}>
                    Alege alt loc
                  </button>
                </section>
              )}
            </div>
          </div>

          {loading ? null : (
            <>
              {/* Întrebările vin abia după rezultat, sub card (§5); le vede cine a sărit peste ele în prima deschidere. Sunt
                  aceleași ca acolo: apa, cu bifă multiplă, și familia, care deschide pasul ei. */}
              {asking ? (
                <section aria-label="Două întrebări" className={`relative rounded-card bg-panel px-4 pb-1 pt-4 ${calm ? "mt-14" : "mt-4"}`}>
                  {/* Bufnița nu stă lângă un verdict ridicat sau moderat (PLAN-IMPLEMENTARE.md §2). */}
                  {calm ? <MascotPeek /> : null}
                  <p className="text-fg-muted">Două răspunsuri și fișa devine a ta.</p>
                  <div role="group" aria-labelledby="loc-apa" className="mt-3">
                    <p id="loc-apa" className="text-[17px] font-semibold leading-snug">
                      Ce apă beți?
                    </p>
                    <p className="text-fg-muted">Puteți alege mai multe.</p>
                    <ul className="mt-1 divide-y divide-line">
                      {WATERS.map(({ id, label }) => {
                        const on = family.apa.includes(id);
                        return (
                          <li key={id}>
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => tapWater(id)}
                              className="flex min-h-[56px] w-full items-center gap-3 py-1 text-left text-[17px] active:bg-raised"
                            >
                              <WaterDrawing id={id} size={40} />
                              <span className="flex-1">{label}</span>
                              <Tick on={on} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <div className="flex items-center gap-3 border-t border-line py-3">
                    <p className="min-w-0 flex-1 text-[17px] font-semibold leading-snug">Cine e în familie?</p>
                    <button type="button" className={`${LINK} -mr-3`} onClick={() => setFlow(3)}>
                      {family.membri.length ? "Schimbă" : "Adaugă"}
                    </button>
                  </div>
                </section>
              ) : null}

              {fisa ? (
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
              ) : null}

              {fisa && !isGps ? <p className="mt-4 text-center tabular-nums text-fg-muted">{PRECOMPUTED}</p> : null}
            </>
          )}
        </Dock>
      </Stage>

      {fullMap ? (
        <div role="dialog" aria-modal="true" aria-label={`Harta: ${p.name}`} className="fixed inset-0 z-50 flex flex-col bg-bg pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-1 px-2 py-1">
            <button type="button" aria-label="Înapoi" onClick={() => window.history.back()} className="grid h-touch w-touch shrink-0 place-items-center rounded-control active:bg-raised">
              <ArrowLeftIcon size={24} aria-hidden />
            </button>
            <h2 className="truncate text-[20px] font-bold">{p.name}</h2>
          </div>
          <ExpoMap variant="embedded" center={p.center} zoom={p.zoom} initialLayer={layer} industry={industry} className="min-h-0 flex-1" />
        </div>
      ) : null}

      <Sheet open={sheet !== null} onClose={() => setOpen(null)} title={sheet?.title ?? ""}>
        {sheet?.body}
      </Sheet>
      {flowEl}
    </>
  );
}

/** Ecranul întreg, sub bara de jos: harta în spate, panoul peste ea. Zona sigură stă în padding, ca s-o citească panoul. */
function Stage({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-10 overflow-hidden pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">{children}</div>;
}

/** Harta pe tot ecranul, în spatele panoului; controalele plutesc peste ea. */
function Hero({
  center,
  zoom,
  layer,
  showMap = true,
  industry,
  inset,
  compact = false,
  children,
}: {
  center: [number, number];
  zoom: number;
  layer?: MapLayerId;
  showMap?: boolean;
  industry?: boolean;
  /** Marginea de sus a panoului așezat (px de la marginea ecranului): locul stă centrat deasupra lui. */
  inset?: number | null;
  /** Panoul e sus: din hartă se vede doar fâșia cu pastila locului, controalele ei se ascund. */
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="absolute inset-0 mx-auto max-w-lg bg-raised">
      {/* `key`: alt loc sau alt strat cere o hartă nouă, fiindcă centrul și stratul sunt doar inițiale. */}
      {showMap ? (
        <ExpoMap
          key={`${center}:${layer}`}
          variant="hero"
          center={center}
          zoom={zoom}
          initialLayer={layer}
          industry={industry}
          compact={compact}
          inset={inset == null ? 0 : Math.max(0, window.innerHeight - inset)}
          className="h-full"
        />
      ) : null}
      {children}
    </div>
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
