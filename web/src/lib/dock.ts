/**
 * Panoul de pe „Locul meu”: trei opriri, date ca distanța de la marginea de sus a ecranului până la marginea de sus a
 * panoului, în ordinea sus (0), mijloc (1), jos (2). Valori mai mari înseamnă panou mai jos și mai multă hartă.
 */
export type Stops = readonly [top: number, middle: number, bottom: number];

/** Cât „aruncă” un gest rapid: unde ar ajunge panoul după încă atâtea milisecunde la aceeași viteză. */
const PROJECT_MS = 200;

/** Oprirea la care se așază panoul după ce degetul îl lasă la `y`, cu viteza `velocity` (px/ms, pozitivă în jos). */
export function nearestStop(stops: Stops, y: number, velocity = 0): number {
  const projected = y + velocity * PROJECT_MS;
  let best = 0;
  for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i] - projected) < Math.abs(stops[best] - projected)) best = i;
  return best;
}

/** Atingerea mânerului: următoarea oprire în sus, iar de sus înapoi jos (ca mânerul foilor din iOS). */
export const nextStop = (stop: number) => (stop + 2) % 3;

/** Poziția sub deget, cu rezistență dincolo de capete: panoul cedează puțin, nu iese de pe ecran. */
export function dragTo(stops: Stops, y: number): number {
  const [min, , max] = stops;
  if (y < min) return min - (min - y) / 3;
  if (y > max) return max + (y - max) / 3;
  return y;
}
