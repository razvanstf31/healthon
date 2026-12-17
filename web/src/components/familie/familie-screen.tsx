"use client";

import { ArrowLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ExportMedic } from "@/components/familie/ExportMedic";
import { RaportareAutomata } from "@/components/familie/RaportareAutomata";
import { PlacePicker } from "@/components/loc/place-picker";
import { FamilyDrawing, WaterDrawing } from "@/components/onboarding/drawings";
import { FamilyList, MemberProfile, Tick } from "@/components/onboarding/family-steps";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/verdict-card";
import { cleanMember, FAMILY_KEY, readFamily, toggleWater, WATERS, type Family, type Member } from "@/lib/family";
import { placeOf, type TeamPlace } from "@/lib/places";
import type { Place } from "@/lib/types";
import team from "../../../public/data/date.json";

const PLACES = (team.locuri as TeamPlace[]).map(placeOf);
const TITLE = "text-[28px] font-bold leading-tight";
const H2 = "text-[17px] font-semibold";
const GROUP = "divide-y divide-line overflow-hidden rounded-card bg-panel";
const ROW = "flex min-h-[64px] w-full items-center gap-3 px-4 py-2 text-left text-[17px] active:bg-raised focus-visible:outline-offset-[-3px]";
const NO_FAMILY: Family = { loc: null, apa: [], membri: [] };
const WATER_WORDS: Record<string, string> = { robinet: "de la robinet", fantana: "din fântână", imbuteliata: "îmbuteliată", filtrata: "filtrată", izvor: "de la izvor sau cișmea" };

/** Ecranul deschis: lista, un om (nou dacă `i` e null), locul casei sau apa casei. */
type View = { kind: "list" } | { kind: "member"; i: number | null; m: Member } | { kind: "loc" } | { kind: "apa" };

function save(f: Family) {
  try {
    localStorage.setItem(FAMILY_KEY, JSON.stringify(f));
  } catch {
    // Mod privat sau spațiu plin: pagina merge mai departe, doar nu ține minte.
  }
}

/**
 * „Familia”: cine locuiește în casă și unde, într-un singur loc. Aici se schimbă locul casei și apa ei, și tot aici se
 * adaugă, se schimbă și se scot oamenii. Fiecare schimbare se salvează pe loc; „Locul meu” și „Cum mă simt” citesc aceeași familie.
 */
export function FamilieScreen() {
  const [family, setFamily] = useState<Family | null | undefined>(undefined);
  const [view, setView] = useState<View>({ kind: "list" });
  const [moved, setMoved] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      setFamily(readFamily(JSON.parse(localStorage.getItem(FAMILY_KEY) ?? "null")));
    } catch {
      setFamily(null);
    }
  }, []);
  // Titlul noului ecran primește focusul: cititorul de ecran spune unde a ajuns, iar tastatura nu rămâne pe un buton dispărut.
  useEffect(() => {
    if (moved) titleRef.current?.focus({ preventScroll: true });
  }, [view.kind, moved]);

  if (family === undefined) return null; // familia se citește din telefon

  const f = family ?? NO_FAMILY;
  const commit = (next: Family) => {
    setFamily(next);
    save(next);
  };
  const open = (v: View) => {
    setMoved(true);
    setView(v);
    window.scrollTo(0, 0);
  };
  const toList = () => open({ kind: "list" });
  /** Locul casei se schimbă: cine are acum același loc ca al casei nu mai are unul „al lui”. */
  const setHouse = (patch: Partial<Pick<Family, "loc" | "apa">>) => {
    const house = { ...f, ...patch };
    commit({ ...house, membri: f.membri.map((m) => cleanMember(m, house)) });
  };
  const item = (i: number) => (moved ? { className: "onb-item", style: { "--onb-i": i } as CSSProperties } : { className: "", style: undefined });
  const enter = moved ? "onb-in" : "";

  if (view.kind === "member") {
    const { i, m } = view;
    /** Fiecare atingere se salvează; un om nou și încă gol nu intră în listă. */
    const edit = (next: Member) => {
      const clean = cleanMember(next, f);
      if (i === null && Object.keys(clean).length === 0) return setView({ kind: "member", i, m: next });
      const index = i ?? f.membri.length;
      commit({ ...f, membri: i === null ? [...f.membri, clean] : f.membri.map((x, j) => (j === i ? clean : x)) });
      setView({ kind: "member", i: index, m: next });
    };
    return (
      <Screen title={i === null ? "Adaugă pe cineva" : "Profilul"} back="Familia" onBack={toList} titleRef={titleRef} className={enter}>
        <MemberProfile
          member={m}
          isNew={i === null}
          house={f}
          places={PLACES}
          footer="mt-8"
          item={item}
          onChange={edit}
          onNod={() => {}}
          onDone={toList}
          onRemove={() => {
            if (i !== null) commit({ ...f, membri: f.membri.filter((_, j) => j !== i) });
            toList();
          }}
        />
      </Screen>
    );
  }

  if (view.kind === "loc") {
    return (
      <Screen title="Unde e casa?" back="Familia" onBack={toList} titleRef={titleRef} className={enter}>
        <p className="mt-2 text-base text-fg-muted">Locul acesta ține pentru toți din familie, afară de cine a spus că locuiește în altă parte.</p>
        <div className="mt-4 rounded-card bg-panel px-4 py-1">
          <PlacePicker
            places={PLACES}
            current={f.loc ?? undefined}
            onPick={(p: Place) => {
              setHouse({ loc: p });
              toList();
            }}
          />
        </div>
      </Screen>
    );
  }

  if (view.kind === "apa") {
    return (
      <Screen title="Ce apă bea casa?" back="Familia" onBack={toList} titleRef={titleRef} className={enter}>
        <p className="mt-2 text-base text-fg-muted">Puteți alege mai multe.</p>
        <ul className={`${GROUP} mt-4`}>
          {WATERS.map(({ id, label }) => {
            const on = f.apa.includes(id);
            return (
              <li key={id}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => setHouse({ apa: toggleWater(f.apa, id) })} className={`${ROW} ${on ? "bg-tint-soft" : ""}`}>
                  <WaterDrawing id={id} size={40} />
                  <span className="flex-1">{label}</span>
                  <Tick on={on} />
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={toList} className={`${BTN_PRIMARY} mt-8`}>
          Gata
        </button>
      </Screen>
    );
  }

  const hasMembers = f.membri.length > 0;
  const hasHouse = hasMembers || f.loc !== null || f.apa.length > 0;
  const apaText = f.apa.length ? f.apa.map((w) => WATER_WORDS[w]).join(", ") : "Nu ați spus încă";
  const apaLine = apaText.charAt(0).toUpperCase() + apaText.slice(1);

  return (
    <div className={`pt-8 ${enter}`}>
      <h1 ref={titleRef} tabIndex={-1} className={TITLE}>
        Familia
      </h1>

      {hasMembers ? (
        <div className="mt-5">
          <FamilyList membri={f.membri} onOpen={(i) => open({ kind: "member", i, m: i === null ? {} : f.membri[i] })} />
        </div>
      ) : (
        <section className="mt-5 flex flex-col items-center rounded-card bg-panel px-6 pb-6 pt-8 text-center">
          <FamilyDrawing size={128} />
          <h2 className="mt-4 text-xl font-semibold">Cine locuiește în casă?</h2>
          <p className="mt-2 text-[17px] leading-snug text-fg-muted">Spuneți-ne cine sunt, și sfaturile din aplicație se potrivesc cu ei: un bebeluș, o gravidă, un bunic cu astm.</p>
          <button type="button" onClick={() => open({ kind: "member", i: null, m: {} })} className={`${BTN_PRIMARY} mt-6`}>
            Adaugă prima persoană
          </button>
        </section>
      )}

      {hasHouse ? (
        <section className="mt-8" aria-labelledby="casa">
          <h2 id="casa" className={`${H2} mb-2`}>
            Casa
          </h2>
          <ul className={GROUP}>
            <li>
              <button type="button" onClick={() => open({ kind: "loc" })} className={ROW}>
                <span className="min-w-0 flex-1">
                  <span className="block text-base text-fg-muted">Locul</span>
                  <span className="block font-semibold">{f.loc ? f.loc.name : "Încă nealeasă"}</span>
                </span>
                <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
              </button>
            </li>
            <li>
              <button type="button" onClick={() => open({ kind: "apa" })} className={ROW}>
                <span className="min-w-0 flex-1">
                  <span className="block text-base text-fg-muted">Apa</span>
                  <span className="block font-semibold">{apaLine}</span>
                </span>
                <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
              </button>
            </li>
          </ul>
        </section>
      ) : null}

      {hasHouse ? <ExportMedic family={f} /> : null}
      {hasHouse ? <RaportareAutomata /> : null}
    </div>
  );
}

/** Un sub-ecran: „Înapoi” sus, titlul care primește focusul, conținutul. */
function Screen({ title, back, onBack, titleRef, className, children }: { title: string; back: string; onBack: () => void; titleRef: React.Ref<HTMLHeadingElement>; className: string; children: ReactNode }) {
  return (
    <div className={className}>
      <div className="h-touch">
        <button type="button" onClick={onBack} className={`${BTN_SECONDARY} -ml-3`}>
          <ArrowLeftIcon size={20} aria-hidden />
          {back}
        </button>
      </div>
      <h1 ref={titleRef} tabIndex={-1} className={`${TITLE} mt-1`}>
        {title}
      </h1>
      {children}
    </div>
  );
}
