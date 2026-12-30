/** Search copy for the hub pages. Only claims the catalog supports. */
export interface HubCopy { title: string; heading: string; description: string; intro: string; sections: [string, string][]; links: [string, string][] }

export const hubCopy: Record<string, HubCopy> = {
  '/shop/dohars': {
    title: 'Dohar Online: Single, Double & King Size', heading: 'Dohars for light, easy nights',
    description: 'Shop light microfiber dohars for summer, monsoon and AC rooms. Single, double and king sizes with delivery across India.',
    intro: 'A dohar is the light cover you reach for when a blanket feels too heavy and no cover feels too little. Ours are microfiber.',
    sections: [
      ['Which dohar size should you buy?', 'Single (60 x 90 inches) suits one person, double (90 x 100 inches) covers a double bed, and king (92 x 106 inches) gives extra spread on a large bed.'],
      ['Can I use a dohar in an AC room?', 'Yes. A dohar is made for mild cold such as AC rooms and monsoon nights. For a colder room, choose an AC comforter.'],
    ],
    links: [['AC comforters', '/shop/ac-comforters'], ['What is a dohar?', '/blog/what-is-a-dohar']],
  },
  '/shop/ac-comforters': {
    title: 'AC Comforter: Single & Double Bed', heading: 'AC comforters for cool rooms',
    description: 'Lightweight 100 and 150 GSM AC comforters for cool rooms and mild weather, in single, double and king sizes.',
    intro: 'An AC comforter is a thinner comforter, made for a cooled room and not for a cold winter night. This range is 100 and 150 GSM microfiber.',
    sections: [
      ['AC comforter or winter comforter?', 'GSM is the weight of the filling per square metre. Around 100 to 200 GSM suits AC rooms and summer; 300 GSM and above is for winter.'],
      ['Which size for a double bed?', 'Choose the double (90 x 100 inches) or king size if you want more drop on the sides.'],
    ],
    links: [['Dohars', '/shop/dohars'], ['Winter comforters', '/shop/comforters']],
  },
  '/shop/satin-pillow-covers': {
    title: 'Satin Pillow Covers Online', heading: 'Satin pillow covers',
    description: 'Smooth satin pillow covers for hair and skin comfort. Shop colours online with delivery across India.',
    intro: 'Satin has a smooth face, so hair and skin slide over it instead of catching as they can on rougher weaves. It is a small change that also makes an easy gift.',
    sections: [
      ['Is satin the same as silk?', 'No. Silk is a natural fibre. Satin is a way of weaving that gives a glossy surface. These covers are satin, not silk.'],
      ['How do I care for satin?', 'Wash in cold water on a gentle cycle, skip bleach and dry in shade. Follow the care label.'],
    ],
    links: [['Satin bedsheets', '/shop/satin-bedsheets'], ['All pillow covers', '/shop/pillows']],
  },
  '/shop/satin-bedsheets': {
    title: 'Satin Bedsheets: Flat & Elastic Fitted', heading: 'Satin bedsheets',
    description: 'Satin bedsheets with pillow covers, flat and elastic fitted, in single, double, queen and king sizes. Delivery across India.',
    intro: 'Satin gives the bed a smooth, glossy finish. Choose a flat sheet to tuck in, or an elastic fitted sheet that grips the mattress.',
    sections: [
      ['Which satin bedsheet size should I buy?', 'Measure your mattress first. Fitted sheets come in single (36 x 75 inches), queen (60 x 78 inches) and king (72 x 78 inches). Flat sheet sizes are listed on the product.'],
      ['Is this a silk bedsheet?', 'No. Silk is a natural fibre. Satin is a way of weaving that gives a glossy surface. These sheets are satin, not silk.'],
    ],
    links: [['Satin pillow covers', '/shop/satin-pillow-covers'], ['Fitted bed sheets', '/shop/fitted'], ['Satin vs silk bedsheets', '/blog/satin-vs-silk-bedsheets']],
  },
  '/shop/mattress-toppers': {
    title: 'Mattress Topper: King & Queen Size', heading: 'Mattress toppers',
    description: 'Quilted mattress toppers in 600, 1000 and 1500 GSM for queen (60 x 78) and king (72 x 78) beds. Delivery across India.',
    intro: 'A mattress topper is a quilted layer that sits on the mattress, under your bedsheet, to add softness. Ours come in 600, 1000 and 1500 GSM.',
    sections: [
      ['Which GSM should I choose?', 'A higher GSM means more filling and a thicker feel. 600 GSM is the slimmest here and 1500 GSM the plushest.'],
      ['Which size do I need?', 'Queen fits a 60 x 78 inch mattress and king fits a 72 x 78 inch mattress. Measure before ordering.'],
      ['Will a topper fix a sagging mattress?', 'No. A topper adds a soft layer, but it cannot restore support to a mattress that sags.'],
    ],
    links: [['Fitted bed sheets', '/shop/fitted'], ['Comforters', '/shop/comforters']],
  },
  '/shop/pillows': {
    title: 'Pillow Covers Online: Cotton, Microfiber & Satin', heading: 'Pillow covers',
    description: 'Pillow covers in cotton, microfiber and satin, including body pillow covers. Delivery across India.',
    intro: 'Change the covers and the whole bed looks new. Choose soft microfiber for easy washing, cotton for a crisper feel, or satin for a smooth finish.',
    sections: [['What size should I order?', 'Measure your pillow. A cover about the same size sits neatly; a much larger one looks loose.']],
    links: [['Satin pillow covers', '/shop/satin-pillow-covers'], ['Bed sheets', '/shop/sheets']],
  },
  '/shop/fitted': {
    title: 'Elastic Fitted Bed Sheets: Single to King', heading: 'Elastic fitted bed sheets',
    description: 'Elastic fitted bed sheets that stay tight on the mattress, in single, double and king sizes. Delivery across India.',
    intro: 'A fitted bed sheet has elastic around the edge that grips the mattress, so it stays smooth without tucking. "Elastic bedsheet" and "fitted bedsheet" mean the same thing.',
    sections: [['How do I pick the right fit?', 'Measure the mattress length, width and height. Check the mattress depth listed on the product before ordering.']],
    links: [['Bed sheets', '/shop/sheets']],
  },
}
