import type { Nivel } from './tipuri'

const CULOARE: Record<Nivel, string> = { ridicat: '#a23b2a', moderat: '#8a5a00', scazut: '#2d6a45', necunoscut: '#5b554c' }
export const culoareNivel = (n: Nivel) => CULOARE[n]

/** Forma nivelului: triunghi = ridicat, romb = moderat, cerc = scăzut, pătrat hașurat = necunoscut. Decorativă, cuvântul e mereu lângă ea. */
export function Forma({ nivel, size = 24 }: { nivel: Nivel; size?: number }) {
  const c = CULOARE[nivel]
  const id = `h-${size}`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="forma">
      {nivel === 'ridicat' && <path d="M12 2.5 22 21H2z" fill={c} />}
      {nivel === 'moderat' && <path d="M12 1.5 22.5 12 12 22.5 1.5 12z" fill={c} />}
      {nivel === 'scazut' && <circle cx="12" cy="12" r="10" fill={c} />}
      {nivel === 'necunoscut' && (
        <>
          <defs>
            <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#d9d2c4" />
              <rect width="2.5" height="6" fill={c} />
            </pattern>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="2" fill={`url(#${id})`} stroke={c} strokeWidth="2" />
        </>
      )}
    </svg>
  )
}
