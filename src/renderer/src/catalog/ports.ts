import type { PortDef as StoredPort, PortDir, TemplatePort as PortDef } from '../model/types'

type Extra = Partial<Omit<PortDef, 'id' | 'connector'>>
export type SimpleConnector = 'usb' | 'dmx' | 'pixel' | 'hdmi' | 'sdi' | 'serial' | 'dc' | 'displayport' | 'xlr' | 'trs' | 'rca' | 'speakon' | 'bornier'

export function rj45(id: string, extra: Extra = {}): PortDef {
  return { id, label: id, connector: 'rj45', speedMbps: 1000, ...extra }
}
export function sfp(id: string, label: string = id): PortDef {
  return { id, label, connector: 'sfp', speedMbps: 1000 }
}
export function sfpPlus(id: string, label: string = id): PortDef {
  return { id, label, connector: 'sfp+', speedMbps: 10000 }
}
export function wifi(): PortDef {
  return { id: 'WIFI', label: 'Wi-Fi', connector: 'wifi' }
}
// Sens déduit du nom du port : un segment IN, IN1… (DMX-IN, HDMI-IN1) est une entrée, OUT, OUT2… une sortie.
export function dirFromId(id: string): PortDir | undefined {
  const parts = id.split('-')
  if (parts.some((s) => /^IN\d*$/.test(s))) return 'in'
  if (parts.some((s) => /^OUT\d*$/.test(s))) return 'out'
  return undefined
}

export function simple(connector: SimpleConnector, id: string, label: string = id, dir: PortDir | undefined = dirFromId(id)): PortDef {
  return dir ? { id, label, connector, dir } : { id, label, connector }
}
export function range(prefix: string, from: number, to: number): string[] {
  const out: string[] = []
  for (let i = from; i <= to; i++) out.push(`${prefix}${i}`)
  return out
}

// Panneau de brassage : avant (A1…An, rangée du haut) et arrière (R1…Rn, rangée du bas).
export function patchPanelPorts(count: number): StoredPort[] {
  const out: StoredPort[] = []
  for (let i = 1; i <= count; i++) out.push({ id: `A${i}`, label: `A${i}`, connector: 'rj45', speedMbps: 1000, row: 'top' })
  for (let i = 1; i <= count; i++) out.push({ id: `R${i}`, label: `R${i}`, connector: 'rj45', speedMbps: 1000, row: 'bottom' })
  return out
}

// Entrée DMX et recopie d’un projecteur (chaîne DMX).
export function dmxThru(): PortDef[] {
  return [simple('dmx', 'DMX-IN', 'DMX IN'), simple('dmx', 'DMX-OUT', 'DMX OUT')]
}
