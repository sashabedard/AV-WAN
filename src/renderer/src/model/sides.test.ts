import { describe, expect, it } from 'vitest'
import type { Device, PortDef, Project } from './types'
import { createProject } from './project'
import { SIDE_GROUPS, flowSides, resolvePortSides, sideGroupOf, sideLayout } from './sides'
import { estimateNodeSize, staticSideCounts } from './layout'
import { nodeSize } from '../canvas/nodeGeometry'

const ports = (prefix: string, connector: PortDef['connector'], n: number): PortDef[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i + 1}`, label: `${prefix} ${i + 1}`, connector }))
const server = (over: Partial<Device> = {}): Device => ({
  id: 'srv',
  templateId: 'media-server',
  name: 'SRV-1',
  position: { x: 0, y: 0 },
  portSide: 'auto',
  // ordre volontairement mélangé : le rangement suit les groupes, puis l'ordre des ports
  ports: [...ports('USB', 'usb', 2), ...ports('ETH', 'rj45', 2), ...ports('DP', 'displayport', 8), ...ports('USB', 'usb', 4).slice(2), { id: 'DC', label: 'DC', connector: 'dc' }],
  portState: {},
  ...over
})
const peer = (id: string, x: number, y: number, connector: PortDef['connector']): Device => ({
  id, templateId: 'display', name: id, position: { x, y }, portSide: 'auto', ports: [{ id: 'IN', label: 'IN', connector }], portState: {}
})
const project = (devices: Device[], links: Project['links'] = []): Project => ({ ...createProject(undefined, 'fr'), devices, links })

describe('sides', () => {
  it('sideGroupOf', () => {
    expect((['rj45', 'sfp', 'sfp+', 'wifi', 'hdmi', 'sdi', 'displayport', 'usb', 'serial', 'dc', 'dmx', 'pixel'] as const).map(sideGroupOf)).toEqual([
      'reseau', 'reseau', 'reseau', 'reseau', 'video', 'video', 'video', 'usb', 'usb', 'alim', 'dmx', 'dmx'
    ])
  })

  it('côtés réglés : 2 / 8 / 4 / 1 ports à gauche / droite / haut / bas', () => {
    const d = server({ portSides: { reseau: 'left', video: 'right', usb: 'top', alim: 'bottom' } })
    const layout = sideLayout(d, resolvePortSides(project([d]), d))
    expect([layout.left.length, layout.right.length, layout.top.length, layout.bottom.length]).toEqual([2, 8, 4, 1])
    expect(layout.top.map((p) => p.id)).toEqual(['USB1', 'USB2', 'USB3', 'USB4'])
  })

  it('un côté par défaut regroupe par type, puis dans l’ordre des ports', () => {
    const d = server({ portSide: 'bottom', portSides: { video: 'right' } })
    const layout = sideLayout(d, resolvePortSides(project([d]), d))
    expect(layout.bottom.map((p) => p.id)).toEqual(['ETH1', 'ETH2', 'USB1', 'USB2', 'USB3', 'USB4', 'DC'])
  })

  it('vidéo « auto » : face au seul câble vidéo ; sans câble vidéo, le côté par défaut', () => {
    const d = server({ portSides: { video: 'auto', reseau: 'top' } })
    const right = peer('scr', 800, 0, 'displayport')
    const below = peer('sw', 0, 2000, 'rj45')
    const links: Project['links'] = [
      { id: 'l1', cableId: 'C-1', a: { deviceId: 'srv', portId: 'DP3' }, b: { deviceId: 'scr', portId: 'IN' }, medium: 'displayport' },
      { id: 'l2', cableId: 'C-2', a: { deviceId: 'srv', portId: 'ETH1' }, b: { deviceId: 'sw', portId: 'IN' }, medium: 'cat6' }
    ]
    const sides = resolvePortSides(project([d, right, below], links), d)
    expect(sideLayout(d, sides).right.map((p) => p.id)).toEqual(['DP1', 'DP2', 'DP3', 'DP4', 'DP5', 'DP6', 'DP7', 'DP8'])
    // défaut de l'appareil (auto) : moyenne des deux voisins → dy 2000 > dx 800 → bas
    expect(sides['DC']).toBe('bottom')
    const alone = resolvePortSides(project([d, below], [links[1]!]), d)
    expect(alone['DP1']).toBe('bottom')
  })

  it('sans portSides : tous les ports du côté résolu de l’appareil, dans leur ordre', () => {
    const d = server({ portSide: 'left' })
    const layout = sideLayout(d, resolvePortSides(project([d]), d))
    expect(layout.left.map((p) => p.id)).toEqual(d.ports.map((p) => p.id))
  })
})

describe('groupe audio', () => {
  it('les connecteurs analogiques sont dans le groupe audio, le dernier', () => {
    expect(sideGroupOf('speakon')).toBe('audio')
    expect(sideGroupOf('xlr')).toBe('audio')
    expect(SIDE_GROUPS.at(-1)).toBe('audio')
  })
})

describe('rangement par sens', () => {
  const dirPorts = (prefix: string, connector: PortDef['connector'], n: number, dir?: 'in' | 'out'): PortDef[] =>
    ports(prefix, connector, n).map((p) => (dir ? { ...p, dir } : p))
  const console_ = (over: Partial<Device> = {}): Device =>
    server({ ports: [...dirPorts('MIC', 'xlr', 8, 'in'), ...dirPorts('OUT', 'xlr', 4, 'out'), { id: 'NET', label: 'NET', connector: 'rj45' }], ...over })

  it('flowSides : les 4 orientations', () => {
    expect(flowSides('in-left')).toEqual({ in: 'left', out: 'right', free: 'bottom' })
    expect(flowSides('in-right')).toEqual({ in: 'right', out: 'left', free: 'bottom' })
    expect(flowSides('in-top')).toEqual({ in: 'top', out: 'bottom', free: 'right' })
    expect(flowSides('in-bottom')).toEqual({ in: 'bottom', out: 'top', free: 'right' })
  })

  it('in-left : entrées à gauche, sorties à droite, réseau en bas', () => {
    const d = console_({ portFlow: 'in-left' })
    const s = resolvePortSides(project([d]), d)
    expect([s['MIC1'], s['OUT1'], s['NET']]).toEqual(['left', 'right', 'bottom'])
  })

  it('in-top : le port sans sens va à droite', () => {
    const d = console_({ portFlow: 'in-top' })
    expect(resolvePortSides(project([d]), d)['NET']).toBe('right')
  })

  it('le sens passe avant le côté du groupe ; le port sans sens garde le côté de son groupe', () => {
    const d = console_({ portFlow: 'in-left', portSides: { audio: 'top', reseau: 'left' } })
    const s = resolvePortSides(project([d]), d)
    expect([s['MIC1'], s['OUT1'], s['NET']]).toEqual(['left', 'right', 'left'])
  })

  it('aucun port orienté : tout va sur le côté libre', () => {
    const d = server({ ports: ports('ETH', 'rj45', 4), portFlow: 'in-left' })
    expect(Object.values(resolvePortSides(project([d]), d))).toEqual(['bottom', 'bottom', 'bottom', 'bottom'])
  })

  it('sideLayout groupe par type dès que portFlow est réglé', () => {
    const d = server({ ports: [{ id: 'A', label: 'A', connector: 'rj45' }, { id: 'B', label: 'B', connector: 'usb' }, { id: 'C', label: 'C', connector: 'rj45' }], portFlow: 'in-left' })
    expect(sideLayout(d, resolvePortSides(project([d]), d)).bottom.map((p) => p.id)).toEqual(['A', 'C', 'B'])
  })

  it('staticSideCounts suit le même rangement', () => {
    expect(staticSideCounts(console_({ portFlow: 'in-left' }))).toEqual({ left: 8, right: 4, bottom: 1, top: 0 })
    expect(staticSideCounts(console_({ portFlow: 'in-left', portSides: { reseau: 'top' } }))).toEqual({ left: 8, right: 4, bottom: 0, top: 1 })
  })

  it('la taille estimée égale la taille du canvas', () => {
    const d = console_({ portFlow: 'in-left' })
    expect(estimateNodeSize(d)).toEqual(nodeSize(d))
    expect(nodeSize(d).h).toBe(16 + 8 * 18)
  })
})
