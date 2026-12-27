export const contact = {
  phone: '+91 88786 48790',
  phoneUrl: 'tel:+918878648790',
  whatsapp: 'https://wa.me/916266875094',
  email: 'textilekhatri@gmail.com',
  address: '84/3 Khatipura, Sukhliya, Gouri Nagar Main Road, Indore, Madhya Pradesh 452003',
  instagram: 'https://www.instagram.com/_sleepino_/',
}

export const policies = [
  { slug: 'shipping-policy', name: 'Shipping policy' },
  { slug: 'return-policy', name: 'Return policy' },
  { slug: 'privacy-policy', name: 'Privacy policy' },
  { slug: 'terms-and-conditions', name: 'Terms of service' },
] as const

// Only list a marketplace where Sleepino really sells.
export const marketplaces = [
  { name: 'Amazon', url: 'https://www.amazon.in/s?rh=p_6:A2SHE96S94C2CM' },
]

// A real person who has agreed, in writing, to be quoted. Leave null otherwise.
export const sleepExpert: { name: string; credentials: string; quote: string; photo: string } | null = null

// Product IDs for the home page Bestsellers row, in order. Empty uses the catalog's spotlight list.
export const bestSellerIds: string[] = []
