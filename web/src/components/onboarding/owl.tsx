"use client";

import { useEffect, useRef } from "react";

/**
 * Bufnița primei deschideri, desenată din grupurile sursei (design/mascota/v3/bufnita/), ca părțile ei să se miște în jurul
 * pivoților din fișiere. O poză e doar un set de unghiuri peste aceeași geometrie, deci trecerea de la o poză la alta e o
 * tranziție CSS, nu o imagine nouă. `Mascot` din ui/ rămâne pentru celelalte ecrane.
 */
export type OwlPose = "salut" | "asculta" | "multumit" | "nu-stiu";

type Brow = [tx: number, ty: number, deg: number];
type Params = { body: number; wingR: number; wingL: number; head: number; look: [number, number]; smile: boolean; browL: Brow; browR: Brow };

// Valorile vin din fișierele de poză; „asculta” e „privire” cu capul și ochii spre răspunsurile de sub ea.
const POSES: Record<OwlPose, Params> = {
  salut: { body: 3, wingR: 8, wingL: -128, head: 6, look: [0, 0], smile: false, browL: [0, -4, 0], browR: [0, -4, 0] },
  asculta: { body: -1, wingR: 7, wingL: -7, head: 7, look: [5, 6], smile: false, browL: [0, -1, 0], browR: [0, -4, 0] },
  multumit: { body: -1, wingR: 4, wingL: -4, head: -4, look: [0, -6], smile: true, browL: [0, -2, 0], browR: [0, -2, 0] },
  "nu-stiu": { body: 0, wingR: 30, wingL: -30, head: 11, look: [0, 0], smile: false, browL: [0, 4, -8], browR: [0, -12, 0] },
};

const rot = (deg: number, x: number, y: number) => ({ transform: `rotate(${deg}deg)`, transformOrigin: `${x}px ${y}px` });
const brow = ([tx, ty, deg]: Brow, x: number) => ({ transform: `translate(${tx}px, ${ty}px) rotate(${deg}deg)`, transformOrigin: `${x}px 109px` });
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * `hop` (salt și aplecarea capului) și `nod` (doar capul) pornesc când cresc; `wave` face un salut cu aripa când devine
 * adevărat. Toate răspund la o atingere sau la deschidere; la mișcare redusă nu pornesc, iar pozele se schimbă pe loc.
 */
/** Umple înălțimea părintelui și stă pe marginea lui de jos-stânga, ca părintele să-i poată schimba mărimea printr-o tranziție. */
export function Owl({ pose, hop = 0, nod = 0, wave = false }: { pose: OwlPose; hop?: number; nod?: number; wave?: boolean }) {
  const p = POSES[pose];
  const jump = useRef<SVGGElement>(null);
  const head = useRef<SVGGElement>(null);
  const wing = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!hop || reduced()) return;
    jump.current?.animate(
      [{ transform: "none" }, { transform: "scale(1.04, 0.95)", offset: 0.16 }, { transform: "translateY(-16px)", offset: 0.5 }, { transform: "scale(1.02, 0.98)", offset: 0.84 }, { transform: "none" }],
      { duration: 420, easing: "ease-out" },
    );
  }, [hop]);

  useEffect(() => {
    if (!(hop || nod) || reduced()) return;
    head.current?.animate([{ transform: "none" }, { transform: "rotate(6deg) translateY(4px)" }, { transform: "none" }], { duration: 380, delay: 40, easing: "cubic-bezier(0.3, 0.7, 0.4, 1)" });
  }, [hop, nod]);

  useEffect(() => {
    if (!wave || reduced()) return;
    wing.current?.animate([{ transform: "none" }, { transform: "rotate(16deg)" }, { transform: "rotate(-6deg)" }, { transform: "rotate(14deg)" }, { transform: "none" }], {
      duration: 1000,
      delay: 420,
      easing: "ease-in-out",
    });
  }, [wave]);

  return (
    <svg viewBox="44 40 330 318" preserveAspectRatio="xMinYMax meet" overflow="visible" aria-hidden className="block h-full w-full">
      <ellipse cx="200" cy="344" rx="92" ry="9" fill="#BBD9F5" />
      <g ref={jump} style={{ transformOrigin: "200px 346px" }}>
        <g fill="#F08A4B">
          <ellipse cx="168" cy="338" rx="6" ry="8" />
          <ellipse cx="180" cy="340" rx="6" ry="8" />
          <ellipse cx="220" cy="340" rx="6" ry="8" />
          <ellipse cx="232" cy="338" rx="6" ry="8" />
        </g>
        <g className="onb-part" style={rot(p.body, 200, 340)}>
          <g className="onb-part" style={rot(p.wingR, 118, 232)}>
            <path d="M116 224C96 240 86 270 90 300C92 312 98 318 104 314C106 322 114 326 120 320C124 326 132 326 134 316C138 286 136 252 128 228Z" fill="#0A2540" />
          </g>
          <g className="onb-part" style={rot(p.wingL, 282, 232)}>
            <g ref={wing} style={{ transformOrigin: "282px 232px" }}>
              <path d="M284 224C304 240 314 270 310 300C308 312 302 318 296 314C294 322 286 326 280 320C276 326 268 326 266 316C262 286 264 252 272 228Z" fill="#0A2540" />
            </g>
          </g>
          <path d="M200 200C262 200 300 238 300 284C300 322 262 338 200 338C138 338 100 322 100 284C100 238 138 200 200 200Z" fill="#0A66C8" />
          <path d="M142 296C156 276 244 276 258 296C266 310 258 322 244 327C230 331 216 332 200 332C184 332 170 331 156 327C142 322 134 310 142 296Z" fill="#DCEBFA" />
          <path d="M158 304H180L186 296L193 314L203 284L210 304H242" fill="none" stroke="#0A66C8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <g className="onb-part" style={rot(p.head, 200, 236)}>
            <g ref={head} style={{ transformOrigin: "200px 236px" }}>
              <path d="M116 78C140 98 166 108 200 108C236 108 262 96 290 70C300 100 306 130 306 166C306 216 262 248 200 248C138 248 94 216 94 166C94 128 102 100 116 78Z" fill="#0A66C8" />
              <circle cx="158" cy="170" r="43" fill="#FFFFFF" />
              <circle cx="242" cy="170" r="43" fill="#FFFFFF" />
              <g className="onb-part" style={{ transform: `translate(${p.look[0]}px, ${p.look[1]}px)` }}>
                <circle cx="162" cy="172" r="19" fill="#0A2540" />
                <circle cx="168.8" cy="165.2" r="5.7" fill="#FFFFFF" />
                <circle cx="238" cy="172" r="19" fill="#0A2540" />
                <circle cx="244.8" cy="165.2" r="5.7" fill="#FFFFFF" />
              </g>
              {/* Obrajii lui „mulțumit” urcă din dedesubt: ochii zâmbesc. */}
              <g className="onb-part" style={{ transform: `scaleY(${p.smile ? 1 : 0})`, transformBox: "fill-box", transformOrigin: "center bottom" }} fill="#0A66C8">
                <path d="M118.77 191Q158 165 197.23 191A44.5 44.5 0 0 1 118.77 191Z" />
                <path d="M202.77 191Q242 165 281.23 191A44.5 44.5 0 0 1 202.77 191Z" />
              </g>
              <g fill="#0A66C8">
                <circle className="onb-lid" cx="158" cy="170" r="45" />
                <circle className="onb-lid" cx="242" cy="170" r="45" />
              </g>
              <g fill="none" stroke="#0A2540" strokeWidth="6" strokeLinecap="round">
                <path className="onb-part" style={brow(p.browL, 150)} d="M128 113Q150 104 172 113" />
                <path className="onb-part" style={brow(p.browR, 250)} d="M228 113Q250 104 272 113" />
              </g>
              <path d="M188 204Q200 199 212 204Q208 222 200 230Q192 222 188 204Z" fill="#F08A4B" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
