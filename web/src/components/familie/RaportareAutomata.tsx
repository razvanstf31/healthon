"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";

const H2 = "text-[17px] font-semibold";
const GROUP = "divide-y divide-line overflow-hidden rounded-card bg-panel";

type Dest = { id: string; nume: string; ce: string; cand: string; ultima: string };

// Simulat pentru pitch: nimic nu pleacă de pe telefon.
const DESTINATARI: Dest[] = [
  { id: "iba", nume: "IBA", ce: "Institutul pentru Boli ale Apei", cand: "Săptămânal", ultima: "ieri, 18:02" },
  { id: "dsp", nume: "DSP", ce: "Direcția de Sănătate Publică", cand: "La depășiri", ultima: "acum 3 zile, 07:40" },
];

const RECENTE = [
  { cine: "IBA", ce: "Rezumat săptămânal, 4 zone", cand: "ieri, 18:02" },
  { cine: "DSP", ce: "Depășire la nitrați, zona Sud", cand: "acum 3 zile, 07:40" },
  { cine: "IBA", ce: "Rezumat săptămânal, 4 zone", cand: "acum 8 zile, 18:01" },
];

const PAYLOAD = {
  versiune: "1.0",
  trimis_la: "2026-12-16T18:02:11+02:00",
  zona: { nivel: "județ", cod: "RO-IS" },
  expunere: {
    apa: { nitrati_mg_l: { medie: 31.4, maxim: 38.0 }, nivel: "moderat" },
    aer: { pm25_ug_m3: { medie: 14.2 }, nivel: "scazut" },
    perioada_zile: 7,
  },
  gospodarie: { persoane: "3-4", grupe_varsta: ["adult", "copil"] },
  identificatori: null,
};

/** Switch în stilul iOS: capsula e controlul însuși, deci intră în regula „capsulă doar pentru comenzi”. */
function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className="group -mr-2 grid h-touch w-touch shrink-0 place-items-center"
    >
      <span className={`relative h-[31px] w-[51px] rounded-full transition-colors duration-200 ${on ? "bg-primary" : "bg-line-strong/50"}`}>
        <span
          className={`absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgb(10_37_64/0.25)] transition-transform duration-200 ${on ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}

/**
 * „Raportare automată” (pitch, simulat): ce destinatari primesc date anonimizate, cât de des și ce anume pleacă.
 * Nu are props: starea comutatoarelor stă aici și nu iese din telefon.
 */
export function RaportareAutomata() {
  const [on, setOn] = useState<Record<string, boolean>>({ iba: true, dsp: true });
  const [sheet, setSheet] = useState(false);

  return (
    <section aria-labelledby="raportare-titlu">
      <h2 id="raportare-titlu" className={H2}>
        Raportare automată
      </h2>
      <p className="mt-1 text-base text-fg-muted">Cu acordul tău, aplicația poate trimite date anonimizate către autorități. Oprești oricând.</p>

      <ul className={`${GROUP} mt-3`}>
        {DESTINATARI.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-4 py-2">
            <div className="min-w-0 flex-1 py-1">
              <p className="text-[17px] font-semibold">
                {d.nume}
                <span className="ml-2 font-normal text-fg-muted">{d.cand}</span>
              </p>
              <p className="text-base text-fg-muted">{d.ce}</p>
              <p className="text-base text-fg-muted">{on[d.id] ? `Ultima trimitere: ${d.ultima}` : "Oprit. Nu se trimite nimic."}</p>
            </div>
            <Switch on={on[d.id]} onChange={() => setOn((s) => ({ ...s, [d.id]: !s[d.id] }))} label={`Trimite către ${d.nume}, ${d.cand.toLowerCase()}`} />
          </li>
        ))}
      </ul>

      <h3 className={`${H2} mt-6`}>Ce se trimite</h3>
      <ul className={`${GROUP} mt-3`}>
        <li className="px-4 py-3">
          <p className="font-semibold">Valori de expunere</p>
          <p className="text-base text-fg-muted">Medii și maxime pe 7 zile, pentru apă și aer, la nivel de județ.</p>
        </li>
        <li className="px-4 py-3">
          <p className="font-semibold">Fără date personale</p>
          <p className="text-base text-fg-muted">Nu pleacă numele, adresa exactă, fotografiile sau sănătatea cuiva din familie.</p>
        </li>
        <li>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="min-h-[56px] w-full px-4 py-2 text-left text-[17px] font-semibold text-primary active:bg-raised focus-visible:outline-offset-[-3px]"
          >
            Vezi exact ce se trimite
          </button>
        </li>
      </ul>

      <h3 className={`${H2} mt-6`}>Trimiteri recente</h3>
      <ol className={`${GROUP} mt-3`}>
        {RECENTE.map((r) => (
          <li key={r.cand} className="px-4 py-3">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{r.cine}</span>
              <span className="shrink-0 text-base text-fg-muted">{r.cand}</span>
            </p>
            <p className="text-base text-fg-muted">{r.ce}</p>
          </li>
        ))}
      </ol>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Ce se trimite">
        <p className="text-base text-fg-muted">Exemplu din ultima trimitere. Câmpul „identificatori” e mereu gol: nu există nume, adresă sau cont.</p>
        <pre
          tabIndex={0}
          aria-label="Exemplu de date trimise, format JSON"
          className="mt-4 overflow-x-auto rounded-card bg-raised p-4 text-[13px] leading-relaxed text-fg"
        >
          <code>{JSON.stringify(PAYLOAD, null, 2)}</code>
        </pre>
      </Sheet>
    </section>
  );
}
