import { describe, expect, it } from 'vitest'
import { TEMPLATES } from './templates'
import { BUILTIN_ICON_NAMES } from './iconNames'
import { CATEGORY_ORDER } from './categories'
import { buildSwitchPorts, defaultPoeBudget, switchSummary } from './switch'
import { getTemplate } from './index'
import { messages } from '../../../shared/i18n/messages'
import { templateText } from './templateText'
import type { StoredTemplate } from '../model/types'
import { DeviceTemplateSchema } from '../model/schema'

describe('TEMPLATES', () => {
  it('a des identifiants uniques, des gabarits valides et des icônes connues', () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
    expect(TEMPLATES.length).toBe(111)
    for (const t of TEMPLATES) {
      const asStored = { ...t, name: templateText(t.name, 'fr'), ports: t.ports.map((p) => ({ ...p, label: templateText(p.label, 'fr') })), ...(t.note !== undefined ? { note: templateText(t.note, 'fr') } : {}) }
      expect(DeviceTemplateSchema.safeParse(asStored).success, t.id).toBe(true)
      expect(t.icon.kind === 'builtin' && (BUILTIN_ICON_NAMES as readonly string[]).includes(t.icon.name), t.id).toBe(true)
      expect(CATEGORY_ORDER).toContain(t.category)
    }
  })

  it('donne des génériques d’éclairage patchables, entrée et recopie DMX', () => {
    const ids = ['moving-spot', 'moving-wash', 'moving-beam', 'par-led', 'led-batten', 'profile-led', 'strobe', 'hazer', 'fog-machine']
    for (const id of ids) {
      const t = TEMPLATES.find((x) => x.id === id)!
      expect(t.category, id).toBe('eclairage')
      expect(t.dmx?.footprint, id).toBeGreaterThan(0)
      expect(t.ports.map((p) => p.id), id).toEqual(['DMX-IN', 'DMX-OUT'])
      expect(t.powerW, id).toBeUndefined() // un générique n’invente pas de watts
    }
  })

  it('décrit le switch par une spec et non par des ports fixes', () => {
    const sw = TEMPLATES.find((t) => t.id === 'switch')!
    expect(sw.ports).toEqual([])
    expect(sw.switch).toEqual({ portCount: 8, poe: 'at', sfpPlus: 2, managed: true })
  })

  it("ne met pas de PoE sur le contrôleur de pixels (alimenté en DC)", () => {
    const pix = TEMPLATES.find((t) => t.id === 'pixel-controller')!
    expect(pix.ports.some((p) => p.poeIn)).toBe(false)
    expect(pix.ports.filter((p) => p.connector === 'pixel')).toHaveLength(4)
  })
})

describe('buildSwitchPorts', () => {
  it('8 ports PoE+ et 2 SFP+ sur une rangée', () => {
    const ports = buildSwitchPorts({ portCount: 8, poe: 'at', sfpPlus: 2, managed: true })
    expect(ports).toHaveLength(10)
    expect(ports.slice(0, 8).every((p) => p.connector === 'rj45' && p.poeOut === 'at' && p.row === 'bottom')).toBe(true)
    expect(ports[8]).toMatchObject({ id: 'SFP+1', label: 'S1', connector: 'sfp+', row: 'bottom' })
  })

  it('24 ports sur deux rangées : impairs en haut, pairs en bas', () => {
    const ports = buildSwitchPorts({ portCount: 24, poe: 'none', sfpPlus: 2, managed: true })
    expect(ports.find((p) => p.id === '1')?.row).toBe('top')
    expect(ports.find((p) => p.id === '2')?.row).toBe('bottom')
    expect(ports.find((p) => p.id === 'SFP+1')?.row).toBe('top')
    expect(ports.some((p) => p.poeOut)).toBe(false)
  })
})

describe('defaultPoeBudget et switchSummary', () => {
  it('suit la table de la spec', () => {
    expect(defaultPoeBudget(5, 'af')).toBe(30)
    expect(defaultPoeBudget(8, 'at')).toBe(120)
    expect(defaultPoeBudget(16, 'bt')).toBe(360)
    expect(defaultPoeBudget(24, 'at')).toBe(400)
    expect(defaultPoeBudget(48, 'bt')).toBe(1000)
    expect(defaultPoeBudget(8, 'none')).toBeUndefined()
  })

  it('résume la configuration', () => {
    expect(switchSummary({ portCount: 8, poe: 'at', sfpPlus: 2, managed: true }, messages('fr'))).toBe('8×PoE+ · 2×SFP+')
    expect(switchSummary({ portCount: 5, poe: 'none', sfpPlus: 0, managed: false }, messages('fr'))).toBe('5 ports')
  })
})

describe('getTemplate', () => {
  it('préfère un gabarit perso au catalogue', () => {
    const custom = { ...TEMPLATES[1]!, name: 'Ma passerelle', ports: [], isCustom: true } as StoredTemplate
    expect(getTemplate({ templates: [custom] }, custom.id)?.name).toBe('Ma passerelle')
    expect(getTemplate({ templates: [] }, 'ptz-ndi')?.code).toBe('CAM')
    expect(getTemplate({ templates: [] }, 'inconnu')).toBeUndefined()
  })

  it('décrit le panneau de brassage : 24 ports avant en haut, 24 arrière en bas, sans PoE', () => {
    const pp = TEMPLATES.find((t) => t.id === 'patch-panel-24')!
    expect(pp).toMatchObject({ category: 'reseau', code: 'PP', icon: { kind: 'builtin', name: 'patch-panel' } })
    expect(pp.ports).toHaveLength(48)
    expect(pp.ports[0]).toMatchObject({ id: 'A1', label: 'A1', connector: 'rj45', row: 'top' })
    expect(pp.ports[24]).toMatchObject({ id: 'R1', label: 'R1', connector: 'rj45', row: 'bottom' })
    expect(pp.ports.some((p) => p.poeOut || p.poeIn)).toBe(false)
  })

  it('décrit l’alimentation : 4 sorties DC, 24 V, courant et puissance à taper', () => {
    const psu = TEMPLATES.find((t) => t.id === 'psu')!
    expect(psu).toMatchObject({ category: 'autre', code: 'PSU', name: { fr: 'Alimentation', en: 'Power supply' }, icon: { kind: 'builtin', name: 'psu' }, psu: { volts: 24 } })
    expect(psu.ports.map((p) => [p.id, p.label, p.connector])).toEqual([
      ['DC-OUT-1', 'DC OUT 1', 'dc'],
      ['DC-OUT-2', 'DC OUT 2', 'dc'],
      ['DC-OUT-3', 'DC OUT 3', 'dc'],
      ['DC-OUT-4', 'DC OUT 4', 'dc']
    ])
  })

  it('donne à la bande LED une entrée de données, une entrée DC et 5 m de WS2812B', () => {
    const led = TEMPLATES.find((t) => t.id === 'led-strip')!
    expect(led.ports.map((p) => [p.id, p.connector])).toEqual([['IN', 'pixel'], ['DC-IN', 'dc']])
    expect(led.ledStrip).toMatchObject({ type: 'ws2812b', volts: 5, pxPerM: 60, lengthM: 5 })
  })
})

describe('audio analogique et sens des ports', () => {
  const t = (id: string) => TEMPLATES.find((x) => x.id === id)!
  const shape = (id: string) => t(id).ports.map((p) => `${p.id}:${p.connector}:${p.dir ?? '-'}`)

  it('les 9 gabarits génériques, avec connecteurs et sens', () => {
    expect(shape('mic')).toEqual(['OUT:xlr:out'])
    expect(shape('analog-console')).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `MIC${i}:xlr:in`), 'MAIN-L:xlr:out', 'MAIN-R:xlr:out', 'AUX1:xlr:out', 'AUX2:xlr:out'
    ])
    expect(shape('power-amp-2ch')).toEqual(['IN-A:xlr:in', 'IN-B:xlr:in', 'OUT-A:speakon:out', 'OUT-B:speakon:out'])
    expect(shape('passive-speaker')).toEqual(['IN:speakon:in', 'THRU:speakon:out'])
    expect(shape('active-speaker')).toEqual(['IN:xlr:in', 'THRU:xlr:out', 'DC-IN:dc:in'])
    expect(shape('passive-sub')).toEqual(['IN:speakon:in', 'THRU:speakon:out'])
    expect(shape('active-sub')).toEqual(['IN-L:xlr:in', 'IN-R:xlr:in', 'THRU-L:xlr:out', 'THRU-R:xlr:out', 'DC-IN:dc:in'])
    expect(shape('di-box')).toEqual(['IN:trs:in', 'OUT:xlr:out'])
    expect(shape('audio-source')).toEqual(['OUT-L:rca:out', 'OUT-R:rca:out'])
    for (const id of ['mic', 'analog-console', 'power-amp-2ch', 'passive-speaker', 'active-speaker', 'passive-sub', 'active-sub', 'di-box', 'audio-source']) {
      expect(t(id).category).toBe('audio')
    }
  })

  it('le catalogue existant est tagué', () => {
    expect(shape('dmx-fixture')).toEqual(['DMX-IN:dmx:in', 'DMX-OUT:dmx:out'])
    expect(shape('poe-injector')).toEqual(['IN:rj45:in', 'OUT:rj45:out'])
    expect(shape('led-strip')).toEqual(['IN:pixel:in', 'DC-IN:dc:in'])
    expect(t('pixel-controller').ports.filter((p) => p.id.startsWith('OUT')).every((p) => p.dir === 'out')).toBe(true)
  })

  it('aucun port réseau orienté, sauf l’injecteur PoE', () => {
    const net = new Set(['rj45', 'sfp', 'sfp+', 'wifi'])
    const oriented = TEMPLATES.filter((x) => x.id !== 'poe-injector').flatMap((x) => x.ports.filter((p) => net.has(p.connector) && p.dir).map((p) => `${x.id}:${p.id}`))
    expect(oriented).toEqual([])
  })
})

describe('modèles audio analogiques nommés', () => {
  const shape = (id: string) => TEMPLATES.find((x) => x.id === id)!.ports.map((p) => `${p.id}:${p.connector}:${p.dir ?? '-'}`)

  it('Crown XLS 1502 : 2 XLR en entrée, speakON et borniers en sortie', () => {
    expect(shape('crown-xls1502')).toEqual(['IN-A:xlr:in', 'IN-B:xlr:in', 'OUT-A:speakon:out', 'OUT-B:speakon:out', 'POST-A:bornier:out', 'POST-B:bornier:out'])
  })

  it('QSC K12.2 et KS118 : entrées combo, renvois XLR', () => {
    expect(shape('qsc-k12-2')).toEqual(['IN-A:xlr:in', 'IN-B:xlr:in', 'THRU-A:xlr:out', 'THRU-B:xlr:out', 'MIX-OUT:xlr:out'])
    expect(shape('qsc-ks118')).toEqual(['IN-A:xlr:in', 'IN-B:xlr:in', 'THRU-A:xlr:out', 'THRU-B:xlr:out'])
  })

  it('Yamaha MG10XU : 4 XLR + 6 jacks en entrée, sorties stéréo XLR, 22,9 W', () => {
    const t = TEMPLATES.find((x) => x.id === 'yamaha-mg10xu')!
    expect(shape('yamaha-mg10xu')).toEqual([
      'MIC1:xlr:in', 'MIC2:xlr:in', 'MIC3:xlr:in', 'MIC4:xlr:in',
      'LINE5:trs:in', 'LINE6:trs:in', 'LINE7:trs:in', 'LINE8:trs:in', 'LINE9:trs:in', 'LINE10:trs:in',
      'ST-L:xlr:out', 'ST-R:xlr:out', 'MONITOR:trs:out', 'AUX:trs:out', 'PHONES:trs:out', 'USB:usb:-'
    ])
    expect(t.powerW).toBe(22.9)
  })

  it('Radial ProDI : jack en entrée et en recopie, XLR en sortie', () => {
    expect(shape('radial-prodi')).toEqual(['IN:trs:in', 'THRU:trs:out', 'OUT:xlr:out'])
  })
})

describe('sorties DMX, fibre et recopies tagués', () => {
  const port = (t: string, p: string) => TEMPLATES.find((x) => x.id === t)!.ports.find((x) => x.id === p)!
  const OUTS: Array<[string, string[]]> = [
    ['lighting-console', ['DMX-A', 'DMX-B']],
    ['dmx-node', ['DMX-1', 'DMX-2']],
    ['pixel-controller', ['DMX']],
    ['enttec-ode-mk3', ['DMX-1', 'DMX-2']],
    ['luminex-luminode-4', ['DMX-1', 'DMX-2', 'DMX-3', 'DMX-4']],
    ['dmxking-edmx4-pro', ['DMX-1', 'DMX-2', 'DMX-3', 'DMX-4']],
    ['advatek-pixlite-a4s-mk3', ['DMX-1']],
    ['advatek-pixlite-t8s-mk3', ['DMX-1']],
    ['enttec-dmx-usb-pro', ['DMX-1']],
    ['novastar-mctrl4k', ['OPT-1', 'OPT-2', 'OPT-3', 'OPT-4']],
    ['novastar-vx1000', ['OPT-1', 'OPT-2']],
    ['brompton-tessera-sx40', ['SDI-THRU']],
    ['brompton-tessera-xd-10g', ['THRU']]
  ]

  it('les 26 ports sont des sorties', () => {
    const all = OUTS.flatMap(([t, ids]) => ids.map((id) => `${t}:${id}:${port(t, id).dir}`))
    expect(all).toHaveLength(26)
    expect(all.filter((s) => !s.endsWith(':out'))).toEqual([])
  })
})
