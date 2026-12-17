import type { ReactNode } from "react";

/**
 * Mascota aplicației (bufnița). Apare rar: la prima deschidere, în stările goale și ca „peek” peste marginea unui card
 * în care are ceva de spus; niciodată lângă un verdict „ridicat”, pe hartă sau în bara de jos. E decor, deci fără alt.
 * Clipitul e în fișierul SVG (public/mascota/); aici sunt doar mișcările întregului personaj, toate ca răspuns la ceva.
 */
type Pose = "privire" | "salut" | "nu-stiu" | "multumit";

/**
 * La „Reduce Motion” browserul cere copia fără clipit (public/mascota/static/, din scripts/mascota-static.mjs):
 * nu ne bazăm pe `prefers-reduced-motion` din interiorul unui SVG încărcat ca imagine. `contents` lasă <img> să se
 * așeze ca înainte, ca și cum <picture> n-ar exista.
 */
function OwlPicture({ file, children }: { file: string; children: ReactNode }) {
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/mascota/static/${file}`} />
      {children}
    </picture>
  );
}

/** Schimbă `hopKey` ca să facă un salt scurt, ca reacție la un răspuns. */
export function Mascot({ pose = "privire", size = 96, hopKey, className = "" }: { pose?: Pose; size?: number; hopKey?: string | number; className?: string }) {
  return (
    <OwlPicture key={hopKey} file={`${pose}.svg`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG local, fără optimizare de imagine */}
      <img src={`/mascota/${pose}.svg`} alt="" width={size} height={size} className={`${hopKey === undefined ? "" : "mascot-hop"} ${className}`} />
    </OwlPicture>
  );
}

/**
 * Bufnița care se uită peste marginea de sus a unui card. Părintele trebuie să fie `relative`; replica ei e primul
 * rând din card, scris de ecran. Urcă o singură dată, la apariție.
 */
export function MascotPeek({ width = 80, className = "right-5" }: { width?: number; className?: string }) {
  const height = Math.round(width * 0.575); // peek.svg are 400×230
  return (
    <span aria-hidden className={`pointer-events-none absolute bottom-full block overflow-hidden ${className}`} style={{ width, height }}>
      <OwlPicture file="peek.svg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mascota/peek.svg" alt="" width={width} height={height} className="mascot-peek block" />
      </OwlPicture>
    </span>
  );
}
