import type { PortDir, Side } from '../model/types'

const INWARD: Record<Side, Side> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

// Pointe du triangle d'un port orienté : une entrée vers l'intérieur de la tuile, une sortie vers l'extérieur.
export function portPointing(side: Side, dir: PortDir): Side {
  return dir === 'in' ? INWARD[side] : side
}
