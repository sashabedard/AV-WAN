// Audio analogique nommé (spec sens-ports-audio, extra 2). Chaque valeur vient de la source citée au-dessus du gabarit ;
// une valeur absente ou contradictoire entre sources est omise et signalée dans la note.
import type { DeviceTemplate } from '../../model/types'
import { ic } from '../ic'
import { range, simple } from '../ports'

export const AUDIO_ANALOG_MODELS: readonly DeviceTemplate[] = [
  // Source : https://www.bhphotovideo.com/c/product/1140555-REG/crown_audio_xls1502_two_channel_525w_power_amplifier.html et https://thomann.ae/crown_xls_1502.htm (consultées le 2026-11-03)
  // 2 × XLR en entrée, 2 × speakON NL4 et 2 paires de borniers en sortie ; 525 W × 2 sous 4 Ω. Consommation : 250 W, 300 W ou 425 W selon la source.
  {
    id: 'crown-xls1502',
    category: 'audio',
    name: { fr: 'Ampli Crown XLS 1502', en: 'Crown XLS 1502 amplifier' },
    code: 'AMP',
    vendor: 'Crown',
    model: 'Crown XLS 1502',
    icon: ic('amplifier'),
    ports: [
      simple('xlr', 'IN-A', 'IN A'), simple('xlr', 'IN-B', 'IN B'),
      simple('speakon', 'OUT-A', 'OUT A'), simple('speakon', 'OUT-B', 'OUT B'),
      simple('bornier', 'POST-A', 'POST A', 'out'), simple('bornier', 'POST-B', 'POST B', 'out')
    ],
    note: { fr: '525 W × 2 sous 4 Ω. Consommation non renseignée : les sources se contredisent (250 à 425 W).', en: '525 W × 2 into 4 Ω. Power draw not set: sources disagree (250 to 425 W).' }
  },
  // Source : https://www.markertek.com/product/qsc-k12-2/qsc-k12-2-12-inch-two-way-2000w-powered-loudspeaker et https://www.bax-shop.co.uk/active-full-range-speaker/qsc-k12-2-2-000w-12-active-speaker (consultées le 2026-11-03)
  // 2 entrées combo XLR / jack, 2 renvois XLR mâles, 1 sortie de mixage XLR ; 2000 W crête ; 1,9 A à 1/8 de puissance sous 120 V.
  {
    id: 'qsc-k12-2',
    category: 'audio',
    name: { fr: 'HP actif QSC K12.2', en: 'QSC K12.2 active speaker' },
    code: 'SPK',
    vendor: 'QSC',
    model: 'QSC K12.2',
    icon: ic('speaker'),
    ports: [
      simple('xlr', 'IN-A', 'IN A'), simple('xlr', 'IN-B', 'IN B'),
      simple('xlr', 'THRU-A', 'THRU A', 'out'), simple('xlr', 'THRU-B', 'THRU B', 'out'), simple('xlr', 'MIX-OUT', 'MIX OUT')
    ],
    note: { fr: 'Entrées combo XLR / jack. Alimentation secteur (IEC). Consommation donnée à 1/8 de puissance seulement (1,9 A sous 120 V).', en: 'XLR / jack combo inputs. Mains power (IEC). Draw given at 1/8 power only (1.9 A at 120 V).' }
  },
  // Source : https://www.fullcompass.com/prod/573844-qsc-ks118-18-inch-powered-subwoofer-3600w et https://www.qsys.com/resource-files/productresources/spk/ks/ks118/q_spk_ks_118_specs_de.pdf (consultées le 2026-11-03)
  // 2 entrées combo XLR / jack verrouillables, 2 renvois XLR mâles ; 3600 W classe D.
  {
    id: 'qsc-ks118',
    category: 'audio',
    name: { fr: 'Sub actif QSC KS118', en: 'QSC KS118 active subwoofer' },
    code: 'SUB',
    vendor: 'QSC',
    model: 'QSC KS118',
    icon: ic('speaker'),
    ports: [simple('xlr', 'IN-A', 'IN A'), simple('xlr', 'IN-B', 'IN B'), simple('xlr', 'THRU-A', 'THRU A', 'out'), simple('xlr', 'THRU-B', 'THRU B', 'out')],
    note: { fr: 'Entrées combo XLR / jack. Alimentation secteur (IEC). Consommation non trouvée sur les fiches.', en: 'XLR / jack combo inputs. Mains power (IEC). Power draw not found on the datasheets.' }
  },
  // Source : https://nl.yamaha.com/files/download/other_assets/2/1507032/MG10XU_technical_specifications_En_B0.pdf (fiche du fabricant, consultée le 2026-11-03)
  // 4 entrées micro / ligne combo, 6 entrées ligne jack, sorties ST (XLR), MONITOR, AUX (FX) noté FX SEND, PHONES, USB 2 in / 2 out ; consommation 22,9 W.
  {
    id: 'yamaha-mg10xu',
    category: 'audio',
    name: { fr: 'Console Yamaha MG10XU', en: 'Yamaha MG10XU mixer' },
    code: 'MIX',
    vendor: 'Yamaha',
    model: 'Yamaha MG10XU',
    icon: ic('audio-console'),
    ports: [
      ...range('MIC', 1, 4).map((id) => simple('xlr', id, id, 'in')),
      ...range('LINE', 5, 10).map((id) => simple('trs', id, id, 'in')),
      simple('xlr', 'ST-L', 'ST L', 'out'), simple('xlr', 'ST-R', 'ST R', 'out'),
      simple('trs', 'MONITOR', 'MONITOR', 'out'), simple('trs', 'FX-SEND', 'FX SEND', 'out'), simple('trs', 'PHONES', 'PHONES', 'out'),
      simple('usb', 'USB')
    ],
    powerW: 22.9,
    note: { fr: 'Entrées 1 à 4 : combo XLR / jack. Les entrées 5 à 10 forment 3 paires stéréo.', en: 'Inputs 1 to 4: XLR / jack combo. Inputs 5 to 10 form 3 stereo pairs.' }
  },
  // Source : https://www.radialeng.com/product/prodi/specifications/ (fiche du fabricant, consultée le 2026-11-03)
  // Entrée et recopie jack 6,35, sortie XLR mâle ; passive, sans alimentation.
  {
    id: 'radial-prodi',
    category: 'audio',
    name: { fr: 'DI Radial ProDI', en: 'Radial ProDI direct box' },
    code: 'DI',
    vendor: 'Radial',
    model: 'Radial ProDI',
    icon: ic('stagebox'),
    ports: [simple('trs', 'IN'), simple('trs', 'THRU', 'THRU', 'out'), simple('xlr', 'OUT')],
    powerW: 0,
    note: { fr: 'DI passive, sans alimentation.', en: 'Passive DI, no power needed.' }
  }
]
