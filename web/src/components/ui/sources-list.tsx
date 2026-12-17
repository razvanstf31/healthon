import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { SOURCES } from "@/lib/sources";

/** Conținutul foii „Surse”: listă grupată, un rând pe sursă, licența la dreapta. Pune-l într-un `<Sheet title="Surse">`. */
export function SourcesList() {
  return (
    <ul className="divide-y divide-line rounded-card bg-raised">
      {SOURCES.map((source) => (
        <li key={source.name}>
          {/* Numele și licența pe primul rând, descrierea pe toată lățimea dedesubt: fără coloană îngustă care rupe textul. */}
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="block min-h-[56px] px-4 py-3 active:bg-line">
            <span className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 font-semibold">{source.name}</span>
              <span className="shrink-0 text-base text-fg-muted">{source.licence}</span>
              <ArrowUpRightIcon size={16} weight="bold" aria-hidden className="shrink-0 self-center text-fg-muted" />
            </span>
            <span className="mt-0.5 block text-base text-fg-muted">{source.what}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
