import type { Water } from "@/lib/family";

/**
 * Desenele întrebărilor, în paleta bufniței (aceleași culori pline, fără contur și fără gradient), pe o pânză de 96 × 96
 * cu umbra pe același sol ca ea. Decorative: textul de lângă ele spune tot.
 */
const INK = "#0A2540";
const BLUE = "#0A66C8";
const SKY = "#DCEBFA";
const MID = "#BBD9F5";
const ORANGE = "#F08A4B";
const CREAM = "#F3E7D3"; // capul oamenilor; conturul îl desparte de cardul alb

function Canvas({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden className="block shrink-0">
      <ellipse cx="48" cy="90" rx="30" ry="4" fill={MID} />
      {children}
    </svg>
  );
}

const WATER: Record<Water, React.ReactNode> = {
  robinet: (
    <>
      <rect x="4" y="30" width="26" height="14" rx="3" fill={INK} />
      <rect x="26" y="26" width="42" height="22" rx="11" fill={BLUE} />
      <rect x="54" y="38" width="14" height="18" rx="5" fill={BLUE} />
      <rect x="44" y="12" width="5" height="16" fill={INK} />
      <rect x="34" y="8" width="25" height="7" rx="3.5" fill={INK} />
      <path d="M61 62c0 0-9 10-9 16a9 9 0 0 0 18 0c0-6-9-16-9-16Z" fill={BLUE} />
      <ellipse cx="57.5" cy="77" rx="2.5" ry="4" fill={SKY} />
    </>
  ),
  fantana: (
    <>
      <path d="M12 34 48 10l36 24Z" fill={INK} />
      <rect x="22" y="30" width="7" height="34" fill={INK} />
      <rect x="67" y="30" width="7" height="34" fill={INK} />
      <rect x="22" y="38" width="52" height="6" rx="3" fill={INK} />
      <rect x="47" y="44" width="2" height="9" fill={INK} />
      <path d="M40 52h16l-2 11H42Z" fill={ORANGE} />
      <rect x="14" y="64" width="68" height="24" rx="5" fill={BLUE} />
      <rect x="10" y="60" width="76" height="8" rx="4" fill={INK} />
      <path d="M14 76h68" stroke={SKY} strokeWidth="2.5" />
      <path d="M34 68v8M60 68v8M46 76v12M24 76v12M72 76v12" stroke={SKY} strokeWidth="2.5" />
    </>
  ),
  imbuteliata: (
    <>
      <rect x="39" y="4" width="18" height="9" rx="2.5" fill={BLUE} />
      <path d="M41 13h14v9c0 5 11 9 11 20v40a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6V42c0-11 11-15 11-20Z" fill={MID} />
      <path d="M30 54h36v28a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6Z" fill={BLUE} opacity="0.45" />
      <rect x="30" y="58" width="36" height="14" fill={BLUE} />
      <rect x="36" y="27" width="5" height="22" rx="2.5" fill="#FFFFFF" opacity="0.8" />
    </>
  ),
  filtrata: (
    <>
      <path d="M70 36c13 0 13 28-1 28" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M22 28h50l-4 54a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6Z" fill={MID} />
      <path d="M25 58h44l-2 24a6 6 0 0 1-6 6H33a6 6 0 0 1-6-6Z" fill={BLUE} opacity="0.45" />
      <rect x="38" y="32" width="18" height="22" rx="5" fill={INK} />
      <path d="M16 22h56a4 4 0 0 1 4 4v4H16Z" fill={BLUE} />
      <path d="M16 22 8 30h10Z" fill={BLUE} />
    </>
  ),
  izvor: (
    <>
      <rect x="40" y="18" width="34" height="66" rx="5" fill={MID} />
      <path d="M36 18 57 4l21 14Z" fill={BLUE} />
      <rect x="50" y="30" width="14" height="14" rx="7" fill="#FFFFFF" />
      <rect x="20" y="48" width="24" height="7" rx="3.5" fill={INK} />
      <rect x="22" y="55" width="4" height="20" rx="2" fill={BLUE} />
      <path d="M8 74h34l-4 14H12Z" fill={BLUE} />
    </>
  ),
};

export function WaterDrawing({ id, size = 64 }: { id: Water; size?: number }) {
  return <Canvas size={size}>{WATER[id]}</Canvas>;
}

export type FigureKind = "bebelus" | "copil" | "adult";

/** Un om ca pictogramă: capul cerneală, haina albastră; copilul e mai mic, bebelușul e înfășat. Fără fețe, fără piele. */
function figure(kind: FigureKind, x: number, scale = 1) {
  if (kind === "bebelus")
    return (
      <g key={`b${x}`}>
        <path d={`M${x - 15} 90c0-16 6-26 15-26s15 10 15 26Z`} fill={MID} />
        <path d={`M${x - 15} 84c8-4 22-4 30 0v6h-30Z`} fill={BLUE} />
        <circle cx={x} cy="60" r="9" fill={CREAM} stroke={MID} strokeWidth="1.5" />
      </g>
    );
  const s = (kind === "copil" ? 0.72 : 1) * scale;
  const top = 90 - 70 * s;
  return (
    <g key={`${kind}${x}`}>
      <path d={`M${x - 18 * s} 90V${top + 38 * s}a${18 * s} ${18 * s} 0 0 1 ${36 * s} 0V90Z`} fill={BLUE} />
      <circle cx={x} cy={top + 12 * s} r={12 * s} fill={CREAM} stroke={MID} strokeWidth="1.5" />
    </g>
  );
}

/** Un om, după vârstă: sub un an bebeluș, sub 14 ani copil; vârsta nespusă e adult. */
export function PersonDrawing({ kind, size = 64 }: { kind: FigureKind; size?: number }) {
  return <Canvas size={size}>{figure(kind, 48)}</Canvas>;
}

/** Familia goală, la „Cine e în familie?”: doi adulți și un copil. */
export function FamilyDrawing({ size = 112 }: { size?: number }) {
  return <Canvas size={size}>{[figure("adult", 22, 0.85), figure("adult", 76, 0.85), figure("copil", 49, 0.86)]}</Canvas>;
}
