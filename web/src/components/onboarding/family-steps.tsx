"use client";

import { CaretRightIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { PlacePicker } from "@/components/loc/place-picker";
import { BTN_PRIMARY } from "@/components/ui/verdict-card";
import { ALLERGENS, canBePregnant, familySummary, isBaby, memberDetails, memberName, parseAge, toggleWater as toggled, WATERS, type Family, type Member, type Water } from "@/lib/family";
import type { Place } from "@/lib/types";
import { PersonDrawing, WaterDrawing, type FigureKind } from "./drawings";

type Item = (i: number) => { className: string; style?: CSSProperties };

const TEXT_BTN = "inline-flex min-h-touch items-center rounded-control px-3 text-[17px] font-semibold text-primary active:bg-tint-soft";
const DANGER_BTN = "-ml-3 inline-flex min-h-touch items-center rounded-control px-3 text-[17px] font-semibold text-danger active:bg-raised";
const LABEL = "block text-[17px] font-semibold";
const GROUP = "divide-y divide-line overflow-hidden rounded-card bg-panel";
const ROW = "flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left text-[17px] transition-colors duration-200 motion-reduce:transition-none";

/** Sub un an bebeluș, sub 14 ani copil; vârsta nespusă se desenează ca adult. */
export const figureOf = (m: Member): FigureKind => (isBaby(m) ? "bebelus" : m.luni !== undefined && m.luni < 14 * 12 ? "copil" : "adult");

/** Bifa rândurilor: cerc gol, apoi plin cu bifă (aceeași formă ca pe cardurile de apă). */
export function Tick({ on }: { on: boolean }) {
  return on ? (
    <span className="onb-pop grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-primary-fg">
      <CheckIcon size={16} weight="bold" aria-hidden />
    </span>
  ) : (
    <span className="h-7 w-7 shrink-0 rounded-full border-2 border-line-strong" />
  );
}

/** „Cine e în familie?”: un rând pe om, cu desenul lui după vârstă, și rândul de adăugat. */
export function FamilyList({ membri, onOpen }: { membri: Member[]; onOpen: (i: number | null) => void }) {
  return (
    <ul className={GROUP}>
      {membri.map((m, i) => {
        const details = memberDetails(m);
        return (
          <li key={i}>
            <button type="button" onClick={() => onOpen(i)} className={`${ROW} min-h-[72px] active:bg-raised`}>
              <PersonDrawing kind={figureOf(m)} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{memberName(m, i)}</span>
                {details ? <span className="block leading-snug text-fg-muted">{details}</span> : null}
              </span>
              <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
            </button>
          </li>
        );
      })}
      <li>
        <button type="button" onClick={() => onOpen(null)} className={`${ROW} font-semibold text-primary active:bg-tint-soft`}>
          <PlusIcon size={22} weight="bold" aria-hidden className="shrink-0" />
          {membri.length ? "Adaugă încă pe cineva" : "Adaugă pe cineva"}
        </button>
      </li>
    </ul>
  );
}

/**
 * Profilul unui om, ca sub-ecran al pasului „Cine e în familie?”. Totul e opțional; locul și apa vin de la casă și se
 * schimbă doar dacă omul trăiește altfel (un rând discret, închis la început).
 */
export function MemberProfile({
  member: m,
  isNew,
  house,
  places,
  footer,
  item,
  onChange,
  onNod,
  onDone,
  onRemove,
}: {
  member: Member;
  isNew: boolean;
  house: Family;
  places: Place[];
  footer: string;
  item: Item;
  onChange: (m: Member) => void;
  onNod: () => void;
  onDone: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [unit, setUnit] = useState<"ani" | "luni">(m.sub1 || (m.luni !== undefined && m.luni < 24) ? "luni" : "ani");
  const [age, setAge] = useState(m.luni === undefined ? "" : String(unit === "luni" ? m.luni : Math.floor(m.luni / 12)));
  const [where, setWhere] = useState(false);
  const [removing, setRemoving] = useState(false);
  const months = parseAge(age, unit);

  function setAgeFrom(text: string, u: "ani" | "luni") {
    setAge(text);
    setUnit(u);
    const v = parseAge(text, u);
    if (v === null) return; // greșit: rămâne vârsta de dinainte, iar câmpul spune ce să scrie
    const { luni: _l, sub1: _s, ...rest } = m;
    onChange(v === undefined ? { ...rest, ...(m.sub1 && u === "luni" ? { sub1: true } : {}) } : { ...rest, luni: v });
  }

  const flip = (patch: Partial<Member>) => {
    onChange({ ...m, ...patch });
    onNod();
  };
  const toggleAllergen = (a: (typeof ALLERGENS)[number]["id"]) => {
    const list = m.alergii ?? [];
    flip({ alergii: list.includes(a) ? list.filter((x) => x !== a) : [...list, a] });
  };
  const water = m.apa ?? house.apa;
  const toggleWater = (w: Water) => flip({ apa: toggled(water, w) });
  const own = m.loc !== undefined || m.apa !== undefined;
  const ownText = familySummary({ loc: m.loc ?? house.loc, apa: water, membri: [] });

  const health: { label: string; on: boolean; patch: Partial<Member> }[] = [
    { label: "Astm", on: !!m.astm, patch: { astm: m.astm ? undefined : true } },
    { label: "Boli de inimă", on: !!m.inima, patch: { inima: m.inima ? undefined : true } },
    ...(canBePregnant(m) ? [{ label: "Însărcinată", on: !!m.sarcina, patch: { sarcina: m.sarcina ? undefined : (true as const) } }] : []),
  ];

  return (
    <>
      <Section n={1} item={item}>
        <label htmlFor={`${id}-nume`} className={LABEL}>
          Numele, dacă vreți
        </label>
        <input
          id={`${id}-nume`}
          name="nume"
          value={m.nume ?? ""}
          onChange={(e) => onChange({ ...m, nume: e.target.value })}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={40}
          placeholder="Maria, bunicul, Luca…"
          className="mt-2 min-h-[52px] w-full rounded-control bg-panel px-4 text-[17px] text-fg placeholder:text-fg-muted"
        />
      </Section>

      <Section n={2} item={item}>
        <label htmlFor={`${id}-varsta`} className={LABEL}>
          Vârsta
        </label>
        <div className="mt-2 flex gap-3">
          <input
            id={`${id}-varsta`}
            name="varsta"
            value={age}
            onChange={(e) => setAgeFrom(e.target.value, unit)}
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={4}
            aria-invalid={months === null || undefined}
            aria-describedby={months === null ? `${id}-varsta-greseala` : undefined}
            className="min-h-[52px] w-24 min-w-0 rounded-control bg-panel px-4 text-[17px] tabular-nums text-fg"
          />
          <div role="radiogroup" aria-label="Unitatea vârstei" className="flex flex-1 rounded-control bg-tint-soft p-1">
            {(["ani", "luni"] as const).map((u) => (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={unit === u}
                onClick={() => setAgeFrom(age, u)}
                className={`min-h-touch flex-1 rounded-[10px] text-[17px] font-semibold transition-colors duration-200 motion-reduce:transition-none ${unit === u ? "bg-panel text-fg shadow-sm" : "text-fg-muted"}`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
        <p id={`${id}-varsta-greseala`} role="status" className="mt-2 font-medium empty:hidden">
          {months === null ? "Scrieți vârsta în cifre, până la 120 de ani." : ""}
        </p>
      </Section>

      <Section n={3} item={item} title="Sănătate">
        <ul className={GROUP}>
          {health.map(({ label, on, patch }) => (
            <li key={label}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => flip(patch)} className={`${ROW} ${on ? "bg-tint-soft" : "active:bg-raised"}`}>
                <span className="flex-1">{label}</span>
                <Tick on={on} />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section n={4} item={item} title="Alergii">
        <div className="grid grid-cols-2 gap-2">
          {ALLERGENS.map(({ id: a, label }) => {
            const on = !!m.alergii?.includes(a);
            return (
              <button
                key={a}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggleAllergen(a)}
                className={`flex min-h-[56px] items-center gap-3 rounded-control px-3 text-left text-[17px] transition-colors duration-200 motion-reduce:transition-none ${on ? "bg-panel font-semibold text-primary" : "bg-panel active:bg-raised"}`}
              >
                <Tick on={on} />
                <span className="min-w-0">{label}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section n={5} item={item} title="Locul și apa">
        <div className="rounded-card bg-panel">
          <div className="flex min-h-[56px] items-center gap-3 py-2 pl-4 pr-1">
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-[17px]">{own ? "Altele decât ale casei" : "Ca ale casei"}</span>
              {ownText ? <span className="block text-fg-muted">{ownText}</span> : null}
            </span>
            <button type="button" aria-expanded={where} onClick={() => setWhere(!where)} className={TEXT_BTN}>
              {where ? "Închide" : "Schimbă"}
            </button>
          </div>
          {where ? (
            <div className="onb-fade border-t border-line px-4 pb-2 pt-4">
              <p className={LABEL}>Unde locuiește</p>
              <PlacePicker places={places} current={m.loc ?? house.loc ?? undefined} onPick={(p) => flip({ loc: p })} />
              <p className={`${LABEL} mt-2`}>Ce apă bea</p>
              <ul className="divide-y divide-line">
                {WATERS.map(({ id: w, label }) => {
                  const on = water.includes(w);
                  return (
                    <li key={w}>
                      <button type="button" role="checkbox" aria-checked={on} onClick={() => toggleWater(w)} className="flex min-h-[56px] w-full items-center gap-3 py-1 text-left text-[17px] active:bg-raised">
                        <WaterDrawing id={w} size={40} />
                        <span className="flex-1">{label}</span>
                        <Tick on={on} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {own ? (
                <button type="button" onClick={() => flip({ loc: undefined, apa: undefined })} className={`${TEXT_BTN} -ml-3 mt-1`}>
                  Ca restul casei
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </Section>

      {isNew ? null : (
        <div className="mt-6">
          {removing ? (
            <div role="group" aria-label="Confirmare" ref={(el) => el?.scrollIntoView({ block: "nearest" })} className="flex scroll-mb-28 flex-wrap items-center gap-x-2">
              <p className="w-full text-[17px]">Sigur scoateți acest profil din familie?</p>
              <button type="button" onClick={onRemove} className={DANGER_BTN}>
                Scoate
              </button>
              <button type="button" onClick={() => setRemoving(false)} className={TEXT_BTN}>
                Lasă
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setRemoving(true)} className={DANGER_BTN}>
              Scoate din familie
            </button>
          )}
        </div>
      )}

      <div className={footer}>
        <button type="button" className={BTN_PRIMARY} onClick={onDone}>
          Gata
        </button>
      </div>
    </>
  );
}

function Section({ n, item, title, children }: { n: number; item: Item; title?: string; children: ReactNode }) {
  const { className, style } = item(n);
  return (
    <section style={style} className={`mt-6 ${className}`}>
      {title ? <h2 className={`${LABEL} mb-2`}>{title}</h2> : null}
      {children}
    </section>
  );
}
