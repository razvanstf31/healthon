"use client";

import { BarcodeIcon, HeartbeatIcon, MapPinIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB = "flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold transition-opacity duration-100 active:opacity-60";

/**
 * Bara de jos: o capsulă de sticlă care plutește peste conținut, cu scanarea ca buton ridicat în mijloc
 * (cea mai folosită acțiune a aplicației). Etichetele au 12 px, ca în barele iOS; restul textului are minimum 16.
 */
export function TabBar() {
  const pathname = usePathname();
  const tab = (href: string) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return { "aria-current": active ? ("page" as const) : undefined, active };
  };
  const loc = tab("/");
  const mananc = tab("/mananc");
  const simt = tab("/simt");

  return (
    <nav aria-label="Secțiuni" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <div className="glass pointer-events-auto mx-auto flex h-[68px] max-w-md items-stretch rounded-full px-2">
        <Link href="/" aria-current={loc["aria-current"]} className={`${TAB} ${loc.active ? "text-primary" : "text-fg-muted"}`}>
          <MapPinIcon size={26} weight={loc.active ? "fill" : "regular"} />
          Locul meu
        </Link>

        {/* ?scan=1: atingerea butonului e chiar intenția de a scana, deci camera se cere atunci. */}
        <Link
          href="/mananc?scan=1"
          aria-current={mananc["aria-current"]}
          className={`relative flex w-[104px] flex-col items-center justify-end pb-3 text-xs font-semibold ${mananc.active ? "text-primary" : "text-fg-muted"}`}
        >
          <span
            className="absolute -top-7 grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-fg shadow-float ring-[3px] ring-white transition-colors duration-100 active:bg-primary-hover"
          >
            <BarcodeIcon size={32} weight="bold" />
          </span>
          Ce mănânc
        </Link>

        <Link href="/simt" aria-current={simt["aria-current"]} className={`${TAB} ${simt.active ? "text-primary" : "text-fg-muted"}`}>
          <HeartbeatIcon size={26} weight={simt.active ? "fill" : "regular"} />
          Cum mă simt
        </Link>
      </div>
    </nav>
  );
}
