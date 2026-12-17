"use client";

import { CaretRightIcon, CheckIcon, DownloadSimpleIcon, StethoscopeIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { Tick } from "@/components/onboarding/family-steps";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/verdict-card";
import { memberDetails, memberName, resolveMember, type Family } from "@/lib/family";
import { readHistory } from "@/lib/food/history";
import { readReports, symptomLabel } from "@/lib/istoric";

const GROUP = "divide-y divide-line overflow-hidden rounded-card bg-raised";
const ROW = "flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left text-[17px] active:bg-tint-soft focus-visible:outline-offset-[-3px]";
const H3 = "mb-2 mt-6 text-[15px] font-semibold text-fg-muted";

const INCLUDE = [
  { id: "expunere", label: "Aerul și apa din zona casei" },
  { id: "produse", label: "Produsele scanate" },
  { id: "simptome", label: "Cum m-am simțit" },
] as const;
type Include = (typeof INCLUDE)[number]["id"];

/** Fiecare om (index) sau toată familia (null). */
type Who = number | null;

/**
 * „Exportă datele”: rândul din Familia și foaia de jos în care alegi cine, ce intră și cui se trimite.
 * Descărcarea e reală (JSON din ce ține telefonul); trimiterea e doar simulată, pentru demonstrație.
 */
export function ExportMedic({ family }: { family: Family }) {
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState<Who>(null);
  const [include, setInclude] = useState<Include[]>(["expunere", "produse", "simptome"]);
  const [other, setOther] = useState(false);
  const [doctor, setDoctor] = useState("");
  const [stage, setStage] = useState<"form" | "sending" | "sent">("form");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const target = other ? doctor.trim() : "medicul de familie";
  const canSend = include.length > 0 && (!other || target.length > 0);
  const on = (id: Include) => include.includes(id);

  const close = () => {
    clearTimeout(timer.current);
    setOpen(false);
    setStage("form");
  };

  function download() {
    const people = family.membri.map((_, i) => ({ i, m: resolveMember(family, i) })).filter(({ i }) => who === null || who === i);
    const data = {
      generat: new Date().toISOString(),
      persoane: people.map(({ i, m }) => ({ nume: memberName(m, i), detalii: memberDetails(m) })),
      ...(on("expunere") ? { expunere: { loc: family.loc?.name ?? null, apa: family.apa } } : {}),
      ...(on("produse") ? { produse: readHistory() } : {}),
      // Răspunsurile din „Cum mă simt” nu păstrează cine a răspuns, deci merg pentru toată casa.
      ...(on("simptome") ? { simptome: readReports().map((r) => ({ simptom: symptomLabel(r), deCand: r.deCand, cati: r.cati, la: r.la })) } : {}),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "expozom-date.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function send() {
    setStage("sending");
    timer.current = setTimeout(() => setStage("sent"), 1100);
  }

  return (
    <>
      <section className="mt-8">
        <ul className="divide-y divide-line overflow-hidden rounded-card bg-panel">
          <li>
            <button type="button" onClick={() => setOpen(true)} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2 text-left text-[17px] active:bg-raised focus-visible:outline-offset-[-3px]">
              <StethoscopeIcon size={24} aria-hidden className="shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Exportă datele</span>
                <span className="block text-base text-fg-muted">Trimite-le medicului sau descarcă-le</span>
              </span>
              <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
            </button>
          </li>
        </ul>
      </section>

      <Sheet open={open} onClose={close} title={stage === "sent" ? "Trimis" : "Exportă datele"}>
        {stage === "sent" ? (
          <div className="flex flex-col items-center px-2 pt-6 text-center">
            <span className="onb-pop grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-fg">
              <CheckIcon size={32} weight="bold" aria-hidden />
            </span>
            <p role="status" className="mt-5 text-xl font-semibold">
              Trimis către {other ? `dr. ${target.replace(/^dr\.?\s+/i, "")}` : target}
            </p>
            <p className="mt-2 text-[17px] leading-snug text-fg-muted">Medicul primește un rezumat curat, pe care îl poate deschide fără cont.</p>
            <button type="button" onClick={close} className={`${BTN_PRIMARY} mt-8`}>
              Gata
            </button>
          </div>
        ) : (
          <>
            <h3 className={`${H3} mt-2`}>Pentru cine</h3>
            <ul role="radiogroup" aria-label="Pentru cine" className={GROUP}>
              {[{ i: null, name: "Toată familia" }, ...family.membri.map((m, i) => ({ i, name: memberName(m, i) }))].map(({ i, name }) => (
                <li key={i ?? "toti"}>
                  <button type="button" role="radio" aria-checked={who === i} onClick={() => setWho(i)} className={ROW}>
                    <span className="flex-1">{name}</span>
                    <Tick on={who === i} />
                  </button>
                </li>
              ))}
            </ul>

            <h3 className={H3}>Ce intră</h3>
            <ul className={GROUP}>
              {INCLUDE.map(({ id, label }) => (
                <li key={id}>
                  <button type="button" role="checkbox" aria-checked={on(id)} onClick={() => setInclude(on(id) ? include.filter((x) => x !== id) : [...include, id])} className={ROW}>
                    <span className="flex-1">{label}</span>
                    <Tick on={on(id)} />
                  </button>
                </li>
              ))}
            </ul>

            <h3 className={H3}>Către cine</h3>
            <ul role="radiogroup" aria-label="Către cine" className={GROUP}>
              {[
                { alt: false, label: "Medicul de familie" },
                { alt: true, label: "Alt medic" },
              ].map(({ alt, label }) => (
                <li key={label}>
                  <button type="button" role="radio" aria-checked={other === alt} onClick={() => setOther(alt)} className={ROW}>
                    <span className="flex-1">{label}</span>
                    <Tick on={other === alt} />
                  </button>
                </li>
              ))}
            </ul>
            {other ? (
              <input
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
                aria-label="Numele sau emailul medicului"
                autoComplete="off"
                maxLength={80}
                enterKeyHint="done"
                placeholder="Numele sau emailul medicului"
                className="mt-3 min-h-[52px] w-full rounded-control bg-raised px-4 text-[17px] text-fg placeholder:text-fg-muted"
              />
            ) : null}

            <button type="button" onClick={send} disabled={!canSend || stage === "sending"} className={`${BTN_PRIMARY} mt-8`}>
              {stage === "sending" ? "Se trimite…" : "Trimite"}
            </button>
            <button type="button" onClick={download} disabled={include.length === 0} className={`${BTN_SECONDARY} mt-2 w-full disabled:opacity-50`}>
              <DownloadSimpleIcon size={20} aria-hidden />
              Descarcă fișierul
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}

export default ExportMedic;
