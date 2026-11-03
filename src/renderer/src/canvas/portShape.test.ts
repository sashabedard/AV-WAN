import { describe, expect, it } from 'vitest'
import { portPointing } from './portShape'

describe('portPointing', () => {
  it('une entrée pointe vers l’intérieur de la tuile', () => {
    expect(portPointing('left', 'in')).toBe('right')
    expect(portPointing('right', 'in')).toBe('left')
    expect(portPointing('bottom', 'in')).toBe('top')
    expect(portPointing('top', 'in')).toBe('bottom')
  })

  it('une sortie pointe vers l’extérieur', () => {
    expect(portPointing('left', 'out')).toBe('left')
    expect(portPointing('top', 'out')).toBe('top')
  })
})
