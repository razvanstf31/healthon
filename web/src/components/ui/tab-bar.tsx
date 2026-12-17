"use client";

import { BarcodeIcon, ClockCounterClockwiseIcon, HeartbeatIcon, MapPinIcon, UsersThreeIcon, type Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Cinci locuri, simetrice: scanarea în mijloc, câte două de fiecare parte. Locurile de la margini sunt mai late, pentru „Cum mă simt” și „Locul meu”, ca etichetele de 12 px să încapă pe un rând până la 320 px.
const TAB = "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold leading-tight tracking-[-0.03em] min-[360px]:tracking-[-0.01em] transition-[opacity,color] duration-200 active:opacity-60";

const LEFT = [
  { href: "/", label: "Locul meu", Icon: MapPinIcon },
  { href: "/familie", label: "Familia", Icon: UsersThreeIcon },
];
const RIGHT = [
  { href: "/istoric", label: "Istoric", Icon: ClockCounterClockwiseIcon },
  { href: "/simt", label: "Cum mă simt", Icon: HeartbeatIcon },
];

/**
 * Bara de jos: o capsulă de sticlă care plutește peste conținut, cu scanarea ca buton ridicat în mijloc
 * (cea mai folosită acțiune a aplicației). Etichetele au 12 px, ca în barele iOS; restul textului are minimum 16.
 */
export function TabBar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const tab = ({ href, label, Icon }: { href: string; label: string; Icon: Icon }) => {
    const active = isActive(href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${TAB} ${active ? "text-primary" : "text-fg-muted"}`}>
        <Icon size={26} weight={active ? "fill" : "regular"} aria-hidden />
        <span className="max-w-full text-balance text-center">{label}</span>
      </Link>
    );
  };
  const scan = isActive("/mananc");

  return (
    <nav aria-label="Secțiuni" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-1 pb-[calc(env(safe-area-inset-bottom)+12px)] min-[360px]:px-4">
      <div className="glass pointer-events-auto mx-auto grid h-[68px] max-w-md grid-cols-[minmax(0,1.53fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.53fr)] items-stretch rounded-full px-0 min-[360px]:px-2">
        {LEFT.map(tab)}

        {/* ?scan=1: atingerea butonului e chiar intenția de a scana, deci camera se cere atunci. */}
        <Link
          href="/mananc?scan=1"
          aria-current={scan ? "page" : undefined}
          className={`relative flex min-w-0 flex-col items-center justify-end pb-3 text-xs font-semibold leading-tight tracking-[-0.03em] min-[360px]:tracking-[-0.01em] ${scan ? "text-primary" : "text-fg-muted"}`}
        >
          <span className="absolute -top-7 grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-fg shadow-float ring-[3px] ring-white transition-colors duration-100 active:bg-primary-hover">
            <BarcodeIcon size={32} weight="bold" aria-hidden />
          </span>
          <span className="max-w-full text-center">Ce mănânc</span>
        </Link>

        {RIGHT.map(tab)}
      </div>
    </nav>
  );
}
