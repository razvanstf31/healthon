import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { SOURCES } from "@/lib/sources";

/** Conținutul foii „Surse”: listă grupată, un rând pe sursă, licența la dreapta. Pune-l într-un `<Sheet title="Surse">`. */
export function SourcesList() {
  return (
    <ul className="divide-y divide-line rounded-card bg-raised">
      {SOURCES.map((source) => (
        <li key={source.name}>
          <a href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[56px] items-center gap-3 px-4 py-2.5 active:bg-line">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{source.name}</span>
              <span className="block text-base text-fg-muted">{source.what}</span>
            </span>
            <span className="shrink-0 text-base text-fg-muted">{source.licence}</span>
            <ArrowUpRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
