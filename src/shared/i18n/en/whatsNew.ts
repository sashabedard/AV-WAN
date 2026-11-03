import type { Messages } from '../messages'

export const whatsNew: Messages['whatsNew'] = {
  title: 'What’s new in AV·WAN 1.6 ✨',
  intro: 'An update for everyone who thinks in signal flow: inputs, outputs, and all of analog audio. Enjoy!',
  items: [
    { title: 'Inputs and outputs', text: 'A port can be an input or an output: it becomes a small triangle pointing the way the signal flows.' },
    { title: 'Arrange by direction', text: 'Inputs on the left, outputs on the right, or top and bottom: pick the orientation and the tile sorts itself out.' },
    { title: 'Analog audio', text: 'XLR, jack, RCA, speakON and binding posts join in, with mic / line and speaker cables.' },
    { title: 'Mixer, amp, speakers, subs, DI', text: 'New templates already oriented, from the mic to the sub, ready to drop on the canvas.' },
    { title: 'Well-known models', text: 'Crown XLS 1502, QSC K12.2 and KS118, Yamaha MG10XU, Radial ProDI, with their real connectors.' },
    { title: 'Port names', text: 'No more hovering: “Port names” in the legend, or a checkbox per device, shows “MIC1 · XLR” next to each port.' },
    { title: 'Direction in the sheets', text: 'Every connection in the device sheets says whether the port is an input or an output.' }
  ],
  noteTitle: 'Good to know',
  note: 'Files saved with 1.6 no longer open correctly in 1.5; the first time you open a file, a .bak copy of your original is created next to it.',
  close: 'Let’s go!'
}
