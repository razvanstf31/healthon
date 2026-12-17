import { LEVELS } from "@/lib/levels";
import type { Certainty, Level } from "@/lib/types";

/** Forma nivelului: triunghi, romb, cerc, pătrat hașurat. Citibilă și fără culoare (§2). */
export function LevelShape({ level, size = 20 }: { level: Level; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", "aria-hidden": true, className: `shrink-0 ${LEVELS[level].text}` };
  // Colțuri rotunjite, ca formele să stea lângă litera rotundă a titlurilor.
  const round = { fill: "currentColor", stroke: "currentColor", strokeWidth: 2.5, strokeLinejoin: "round" as const };
  if (level === "ridicat") return <svg {...common}><path d="M10 3.5 17.5 16.5H2.5z" {...round} /></svg>;
  if (level === "moderat") return <svg {...common}><path d="M10 2.5 17.5 10 10 17.5 2.5 10z" {...round} /></svg>;
  if (level === "scazut") return <svg {...common}><circle cx="10" cy="10" r="8" fill="currentColor" /></svg>;
  return (
    <svg {...common}>
      <defs>
        <pattern id="hasura" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="4" fill="currentColor" />
        </pattern>
      </defs>
      <rect x="2" y="2" width="16" height="16" rx="4" fill="url(#hasura)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Un rând de fișă: „Apă ▲ ridicat · estimat”. Rândurile unui grup se despart cu o linie fină. */
export function LevelRow({ label, level, certainty }: { label: string; level: Level; certainty?: Certainty }) {
  return (
    <div className="flex min-h-[56px] flex-1 items-center gap-3 py-2 text-left">
      <span className="w-14 shrink-0 font-semibold">{label}</span>
      <LevelShape level={level} size={20} />
      <span className={`font-semibold ${LEVELS[level].text}`}>{LEVELS[level].word}</span>
      {certainty ? <span className="ml-auto text-base text-fg-muted">{certainty}</span> : null}
    </div>
  );
}
