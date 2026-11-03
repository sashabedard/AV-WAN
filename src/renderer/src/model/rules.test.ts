import { describe, expect, it } from 'vitest'
import { messages } from '../../../shared/i18n/messages'
import { sampleProject } from './__fixtures__/sample'
import { familyLabels, connectorFamily, isRackDevice, canConnectPorts, canReconnect, defaultMedium, isPortFree, nextCableId, nextDeviceName, pickPort, isPatchPanel, patchPanelPosition, portDisplayLabel, passThroughPeer } from './rules'
import { createDevice, createProject } from './project'
import type { PortDef, Project } from './types'

function withDevices(p: Project, ...templateIds: string[]): Project {
  let out = p
  for (const t of templateIds) out = { ...out, devices: [...out.devices, createDevice(out, t, { x: 0, y: 400 }, { lang: 'fr', id: t })] }
  return out
}

describe('isPortFree et canConnectPorts', () => {
  it("un port RJ45 n'accepte qu'un câble", () => {
    const p = sampleProject()
    expect(isPortFree(p, { deviceId: 'sw1', portId: '1' })).toBe(false)
    expect(isPortFree(p, { deviceId: 'sw1', portId: '2' })).toBe(true)
    expect(isPortFree(p, { deviceId: 'sw1', portId: '99' })).toBe(false)
  })

  it('refuse les connecteurs incompatibles et un appareil relié à lui-même', () => {
    const p = withDevices(sampleProject(), 'led-strip')
    expect(canConnectPorts(p, { deviceId: 'sw1', portId: '2' }, { deviceId: 'led-strip', portId: 'IN' })).toBe(false)
    expect(canConnectPorts(p, { deviceId: 'sw1', portId: '2' }, { deviceId: 'sw1', portId: '3' })).toBe(false)
  })

  it("la radio d'un point d'accès accepte plusieurs clients, une seule fois chacun", () => {
    let p = withDevices(sampleProject(), 'ap', 'esp32-devkit', 'arduino-r4-wifi')
    const ap = { deviceId: 'ap', portId: 'WIFI' }
    p = { ...p, links: [...p.links, { id: 'w1', cableId: 'C-002', a: { deviceId: 'esp32-devkit', portId: 'WIFI' }, b: ap, medium: 'wifi' }] }
    expect(canConnectPorts(p, { deviceId: 'arduino-r4-wifi', portId: 'WIFI' }, ap)).toBe(true)
    expect(canConnectPorts(p, { deviceId: 'esp32-devkit', portId: 'WIFI' }, ap)).toBe(false)
  })
})

describe('defaultMedium, nextCableId, nextDeviceName', () => {
  it('choisit un médium selon le connecteur', () => {
    expect(defaultMedium('rj45')).toBe('cat6')
    expect(defaultMedium('sfp+')).toBe('om4')
    expect(defaultMedium('wifi')).toBe('wifi')
    expect(defaultMedium('dmx')).toBe('dmx')
  })

  it('ne comble pas les trous : continue après le plus grand numéro existant', () => {
    const p = sampleProject()
    p.links.push({ ...p.links[0]!, id: 'l9', cableId: 'C-007' })
    expect(nextCableId(p)).toBe('C-008')
    expect(nextCableId({ ...p, links: [] })).toBe('C-001')
    // Limite documentée : C-002 est un trou et n'est pas réutilisé.
    expect(nextCableId({ ...p, links: [{ ...p.links[0]!, id: 'a', cableId: 'C-001' }, { ...p.links[0]!, id: 'b', cableId: 'C-003' }] })).toBe('C-004')
  })

  it('trouve le premier nom libre', () => {
    expect(nextDeviceName(sampleProject(), 'SW')).toBe('SW-2')
  })
})

describe('pickPort', () => {
  it('préfère un port PoE pour un appareil alimenté par PoE', () => {
    const p = withDevices(sampleProject(), 'dante-avio')
    expect(pickPort(p, { deviceId: 'dante-avio', portId: 'ETH' }, 'sw1')).toBe('2')
  })

  it("renvoie undefined s'il n'y a aucun port compatible libre", () => {
    const p = withDevices(sampleProject(), 'led-strip')
    expect(pickPort(p, { deviceId: 'led-strip', portId: 'IN' }, 'sw1')).toBeUndefined()
  })
})

describe('canReconnect', () => {
  it('déplace un bout vers un port libre compatible, y compris son port actuel', () => {
    const p = sampleProject()
    expect(canReconnect(p, 'l1', 'a', { deviceId: 'sw1', portId: '2' })).toBe(true)
    expect(canReconnect(p, 'l1', 'a', { deviceId: 'sw1', portId: '1' })).toBe(true)
  })

  it('refuse un connecteur incompatible, les deux bouts sur le même appareil, un câble inconnu', () => {
    const p = sampleProject()
    expect(canReconnect(p, 'l1', 'b', { deviceId: 'cam1', portId: 'HDMI' })).toBe(false)
    expect(canReconnect(p, 'l1', 'b', { deviceId: 'sw1', portId: '2' })).toBe(false)
    expect(canReconnect(p, 'inconnu', 'a', { deviceId: 'sw1', portId: '2' })).toBe(false)
  })
})

describe('isRackDevice', () => {
  it('reconnaît les façades de rack : switch et panneau de brassage', () => {
    const p = createProject(undefined, 'fr')
    expect(isRackDevice(createDevice(p, 'switch', { x: 0, y: 0 }, { lang: 'fr' }))).toBe(true)
    expect(isRackDevice(createDevice(p, 'patch-panel-24', { x: 0, y: 0 }, { lang: 'fr' }))).toBe(true)
    expect(isRackDevice(createDevice(p, 'ptz-ndi', { x: 0, y: 0 }, { lang: 'fr' }))).toBe(false)
  })
})

it('range la prise « Alim DC » dans sa propre famille', () => {
  expect(connectorFamily('dc')).toBe('dc')
  expect(defaultMedium('dc')).toBe('dc')
  expect(familyLabels(messages('fr')).dc).toBe('alim DC')
})

describe('prises d’un panneau de brassage', () => {
  const p0 = withDevices(sampleProject(), 'patch-panel-24', 'led-strip')
  const pp = p0.devices.find((d) => d.id === 'patch-panel-24')!
  const port = (id: string) => pp.ports.find((x) => x.id === id)!

  it('donne la position (numéro, face) d’une prise sans toucher à son identifiant', () => {
    expect(isPatchPanel(pp)).toBe(true)
    expect(patchPanelPosition(pp, 'A3')).toEqual({ n: 3, side: 'front' })
    expect(patchPanelPosition(pp, 'R12')).toEqual({ n: 12, side: 'back' })
    expect(patchPanelPosition(p0.devices[0]!, '1')).toBeUndefined()
    expect(patchPanelPosition(p0.devices.find((d) => d.id === 'led-strip')!, 'A3')).toBeUndefined()
  })

  it('nomme la prise « 3 avant » / « 3 front » ; les autres appareils gardent leur libellé', () => {
    expect(portDisplayLabel(pp, port('A3'), messages('fr'))).toBe('3 avant')
    expect(portDisplayLabel(pp, port('A3'), messages('en'))).toBe('3 front')
    expect(portDisplayLabel(pp, port('R3'), messages('fr'))).toBe('3 arrière')
    expect(portDisplayLabel(pp, port('R3'), messages('en'))).toBe('3 back')
    const sw = p0.devices[0]!
    expect(portDisplayLabel(sw, sw.ports.find((x) => x.id === '1')!, messages('fr'))).toBe('1')
    const eth = { id: 'ETH', label: 'ETH', connector: 'rj45', speedMbps: 1000 } as PortDef
    expect(portDisplayLabel(sw, eth, messages('fr'))).toBe('ETH')
  })

  it('le passage avant ⇄ arrière ne change pas', () => {
    expect(passThroughPeer(pp, 'A3')).toBe('R3')
  })
})

describe('audio analogique', () => {
  it('XLR, jack et RCA forment la famille ligne', () => {
    expect(connectorFamily('trs')).toBe(connectorFamily('xlr'))
    expect(connectorFamily('rca')).toBe(connectorFamily('xlr'))
  })

  it('speakON et bornier forment la famille HP, distincte de la ligne', () => {
    expect(connectorFamily('speakon')).toBe(connectorFamily('bornier'))
    expect(connectorFamily('xlr')).not.toBe(connectorFamily('speakon'))
  })

  it('câble par défaut : ligne pour XLR/jack/RCA, HP pour speakON/bornier', () => {
    expect(defaultMedium('rca')).toBe('audio-ligne')
    expect(defaultMedium('xlr')).toBe('audio-ligne')
    expect(defaultMedium('bornier')).toBe('hp')
    expect(defaultMedium('speakon')).toBe('hp')
  })

  it('on branche un XLR sur un jack de deux appareils', () => {
    const p = createProject(undefined, 'fr')
    const a = { ...createDevice(p, 'dmx-fixture', { x: 0, y: 0 }, { lang: 'fr' }), id: 'a', ports: [{ id: 'OUT', label: 'OUT', connector: 'xlr' as const }] }
    const b = { ...createDevice(p, 'dmx-fixture', { x: 0, y: 0 }, { lang: 'fr' }), id: 'b', ports: [{ id: 'IN', label: 'IN', connector: 'trs' as const }] }
    const q = { ...p, devices: [a, b] }
    expect(canConnectPorts(q, { deviceId: 'a', portId: 'OUT' }, { deviceId: 'b', portId: 'IN' })).toBe(true)
  })
})
