export const categories = [
  {
    id: 'sheets', name: 'Bed sheets', image: 'sheets', official: '/BED-SHEET/collection/2E5ecGB6',
    description: 'From crisp cotton to smooth satin.',
    sub: [
      ['cotton-sheets', 'Cotton bed sheets', '/COTTON-BEDSHEET/collection/4Uy-31_1'],
      ['microfiber-sheets', 'Microfiber bed sheets', '/MICROFIBER-BEDSHEET/collection/iGFMvJQU'],
      ['round-elastic-sheets', 'Round elastic bed sheets', '/ROUND-ELASTIC-BEDSHEET/collection/pU8D1y96'],
      ['printed-sheets', 'Printed bed sheets', '/PRINTED-BEDSHEET/collection/gRwJ9y9N'],
      ['satin-sheets', 'Satin bed sheets', '/SATIN-BEDSHEETS/collection/LYjSsmB1'],
    ],
  },
  {
    id: 'comforters', name: 'Comforters', image: 'comforters', official: '/COMFORTER/collection/DhVF0OLZ',
    description: 'Light layers and winter weights.',
    sub: [
      ['comforters-600', 'Heavy winter · 600 GSM', '/HEAVY-WINTER-COMFORTER-600-GSM/collection/ZFEdTnUb'],
      ['comforters-500', 'Heavy winter · 500 GSM', '/HEAVY-WINTER-COMFORTER-500-GSM/collection/Kxk1mjLH'],
      ['comforters-400', 'Mid-winter · 400 GSM', '/MID-WINTER-COMFORTER-400-GSM/collection/EEH4oo8u'],
      ['comforters-300', 'Mid-winter · 300 GSM', '/MID-WINTER-COMFORTER-300-GSM/collection/zAaaFAxp'],
      ['comforters-200', 'All-season · 200 GSM', '/ALL-SEASON-COMFORTER-200-GSM/collection/inDrHa6g'],
      ['comforters-100', 'Lightweight comforters', '/COMFORTER/collection/DhVF0OLZ'],
      ['dohars', 'All-season dohars', '/ALL-SEASON--200-GSM-DOHARS/collection/vRjEZ2Mp'],
    ],
  },
  {
    id: 'fitted', name: 'Fitted sheets', image: 'fitted', official: '/FITTED-BED-SHEET/collection/IZDVAUlQ',
    description: 'A snug fit, corner to corner.',
    sub: [
      ['cotton-fitted', 'Cotton fitted sheets', '/COTTON-FITTED/collection/2VX9ANvB'],
      ['microfiber-fitted', 'Microfiber fitted sheets', '/MICROFIBER-FITTED/collection/KHu-4D-o'],
      ['printed-fitted', 'Printed fitted sheets', '/PRINTED-FITTED/collection/oBx-CpO1'],
      ['satin-fitted', 'Satin fitted sheets', '/SATIN-FITTED-BEDSHEET/collection/rV45gcyI'],
    ],
  },
  {
    id: 'pillows', name: 'Pillow covers', image: 'pillows', official: '/PILLOW-COVER/collection/BB-D7Sle',
    description: 'Soft finishes for every pillow.',
    sub: [
      ['body-pillow-covers', 'Body pillow covers', '/BODY-PILLOW-COVER/collection/O4E5wzMC'],
      ['cotton-pillow-covers', 'Cotton pillow covers', '/COTTON-PILLOW-COVER/collection/JHrnYezW'],
      ['microfiber-pillow-covers', 'Microfiber pillow covers', '/MICROFIBER-PILLOW-COVER/collection/18fqvSQj'],
    ],
  },
  {
    id: 'skirts', name: 'Bed skirts', image: 'skirts', official: '/BED-SKIRT/collection/mkSPuM6O',
    description: 'A tailored finish for the bed.',
    sub: [
      ['wrap-around', 'Wrap-around bed skirts', '/WRAP-AROUND/collection/YGnNcXnT'],
      ['box-pleated', 'Box-pleated bed skirts', '/BOX-PLATED-BED-SKIRT/collection/pGXtjY0R'],
    ],
  },
  {
    id: 'more', name: 'More for the bedroom', image: 'more', official: '/MORE/collection/rqLEV_7s',
    description: 'Pillows, duvet covers and curtains.',
    sub: [
      ['bed-pillows', 'Pillows', '/PILLOW/collection/Mq2WEovS'],
      ['duvet-covers', 'Duvet covers', '/DUVET-COVER/collection/7YLfNiKQ'],
      ['curtains', 'Curtains', '/CURTAINS/collection/bJfe2pje'],
    ],
  },
] as const

export type CategoryId = typeof categories[number]['id']

export const edits = [
  { id: 'ac-comforters', name: 'AC comforters', official: '' },
  { id: 'satin-pillow-covers', name: 'Satin pillow covers', official: '' },
  { id: 'satin-bedsheets', name: 'Satin bedsheets', official: '' },
  { id: 'mattress-toppers', name: 'Mattress toppers', official: '' },
  { id: 'spotlight', name: 'In the spotlight', official: '/IN-THE-SPOTLIGHT/collection/M-DL6MH9' },
  { id: 'satin-edit', name: 'The satin edit', official: '/SATIN-BEDSHEETS/collection/LYjSsmB1' },
  { id: 'premium', name: 'Premium collection', official: '/PREMIMUM-COLLECTION/collection/EIrInhVm' },
] as const

export const shopPath = (id: string) => '/shop/' + id
export const officialId = (path: string) => path.split('/').at(-1)

/** Which products a /shop/<id> page lists. The page and the crawler HTML both use this. */
export function inCollection(product: { category: string; collections: string[]; material?: string; title: string }, id: string) {
  if (categories.some((category) => category.id === id)) return product.category === id
  if (id === 'comforters-100' && product.category === 'comforters' && /\b(100|150)\s*gsm\b/i.test(product.title)) return true
  if (id === 'ac-comforters') return product.category === 'comforters' && /\b(100|150)\s*gsm\b/i.test(product.title) && !/dohar/i.test(product.title)
  if (id === 'satin-bedsheets') return product.material === 'Satin' && (product.category === 'sheets' || product.category === 'fitted')
  if (id === 'mattress-toppers') return /mattress topper/i.test(product.title)
  if (id === 'satin-edit') return product.material === 'Satin'
  if (id === 'satin-pillow-covers') return product.category === 'pillows' && product.material === 'Satin'
  const official = edits.find((item) => item.id === id)?.official || categories.flatMap((category) => [...category.sub]).find((sub) => sub[0] === id)?.[2]
  return Boolean(official) && product.collections.includes(officialId(official!) ?? '')
}
