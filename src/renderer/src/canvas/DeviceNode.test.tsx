// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { act } from 'react'
import { ReactFlowProvider, type NodeProps } from '@xyflow/react'
import { DeviceNode } from './DeviceNode'
import { projectStore } from '../store/projectStore'
import { sampleProject } from '../model/__fixtures__/sample'
import type { Device } from '../model/types'
import type { DeviceFlowNode } from './toFlow'

const mixer: Device = {
  id: 'mix',
  templateId: 'dmx-fixture',
  name: 'MIX-1',
  position: { x: 0, y: 0 },
  portSide: 'auto',
  portFlow: 'in-left',
  ports: [
    { id: 'MIC1', label: 'MIC1', connector: 'xlr', dir: 'in' },
    { id: 'MAIN-L', label: 'MAIN L', connector: 'xlr', dir: 'out' },
    { id: 'NET', label: 'NET', connector: 'rj45' }
  ],
  portState: {}
}

function renderMixer() {
  const sides = { MIC1: 'left', 'MAIN-L': 'right', NET: 'bottom' }
  const props = { id: 'mix', selected: false, data: { device: mixer, template: undefined, sides, ports: {}, vlans: [], line2: '', vms: [] } } as unknown as NodeProps<DeviceFlowNode>
  return render(
    <ReactFlowProvider>
      <DeviceNode {...props} />
    </ReactFlowProvider>
  )
}
const handle = (c: HTMLElement, id: string): HTMLElement => c.querySelector(`.react-flow__handle[data-handleid="${id}"]`) as HTMLElement

beforeEach(() => projectStore.getState().loadProject(sampleProject(), null))
afterEach(cleanup)

describe('DeviceNode : sens des ports', () => {
  it('une entrée à gauche est un triangle qui pointe vers la droite', () => {
    const { container } = renderMixer()
    expect(handle(container, 'MIC1').classList.contains('port--tri-right')).toBe(true)
    expect(handle(container, 'MIC1').title).toContain('Entrée')
  })

  it('une sortie à droite pointe vers la droite', () => {
    expect(handle(renderMixer().container, 'MAIN-L').classList.contains('port--tri-right')).toBe(true)
  })

  it('un port sans sens reste carré', () => {
    expect(handle(renderMixer().container, 'NET').className).not.toContain('port--tri')
  })
})

describe('DeviceNode : noms des ports', () => {
  const tags = (c: HTMLElement): string[] => [...c.querySelectorAll('.port__tag')].map((t) => t.textContent ?? '')
  const renderWith = (device: Device) => {
    const sides = { MIC1: 'left', 'MAIN-L': 'right', NET: 'bottom' }
    const props = { id: 'mix', selected: false, data: { device, template: undefined, sides, ports: {}, vlans: [], line2: '', vms: [] } } as unknown as NodeProps<DeviceFlowNode>
    return render(
      <ReactFlowProvider>
        <DeviceNode {...props} />
      </ReactFlowProvider>
    ).container
  }

  it('éteint : aucune étiquette', () => {
    expect(tags(renderWith(mixer))).toEqual([])
  })

  it('par appareil : nom et type de chaque port', () => {
    expect(tags(renderWith({ ...mixer, portLabels: true })).sort()).toEqual(['MAIN L · XLR', 'MIC1 · XLR', 'NET · RJ45'])
  })

  it('global : toutes les tuiles', () => {
    act(() => projectStore.getState().setPortLabels(true))
    const c = renderWith(mixer)
    expect(tags(c)).toHaveLength(3)
    expect(c.querySelector('.dn')!.classList.contains('dn--ports')).toBe(true)
  })
})
