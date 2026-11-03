import type { Device, PortDef, PortDir, Side } from '../model/types'
import type { Messages } from '../../../shared/i18n/messages'
import { connectorLabel } from '../catalog/labels'
import { isRackDevice } from '../model/rules'

const INWARD: Record<Side, Side> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

// Pointe du triangle d'un port orienté : une entrée vers l'intérieur de la tuile, une sortie vers l'extérieur.
export function portPointing(side: Side, dir: PortDir): Side {
  return dir === 'in' ? INWARD[side] : side
}

// Noms des ports (réglage global ou par appareil) ; jamais sur une façade de baie, qui a ses numéros.
export function showsPortLabels(global: boolean, device: Device): boolean {
  return !isRackDevice(device) && (global || device.portLabels === true)
}

export function portTagText(port: PortDef, m: Messages): string {
  return `${port.label} · ${connectorLabel(port.connector, m)}`
}

// Écart entre la prise et son étiquette.
export const TAG_GAP = 10
// Place prise par l'étiquette hors de la tuile (police mono 9 px ≈ 5,4 px par caractère, marges 3 px, 6 px d'air) :
// le câble y passe dessous, et ses bagues, son éclair et son badge commencent au-delà.
export function portTagClearance(text: string): number {
  return TAG_GAP + Math.ceil(text.length * 5.4) + 6 + 6
}
