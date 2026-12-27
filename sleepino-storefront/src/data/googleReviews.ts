// Sleepino's Google Business Profile. Update rating and count from the listing when they change.
export const googleListing = {
  rating: 4.9,
  count: 204,
  checked: 'December 2026',
  url: 'https://maps.google.com/?cid=17432518855868987239',
}

// Reviews copied by the store owner from the Business Profile, in the customer's own words.
// Example: { name: 'Customer name', rating: 5, text: 'What they wrote.' }
// Longer reviews are shortened to their first complete sentences.
export const googleReviews: { name: string; rating: number; text: string }[] = [
  { name: 'Princy Jain', rating: 5, text: 'I am really happy with my Sleepino bedsheet purchase. The bedsheet has a beautiful design and gives my bedroom a fresh and elegant look. The fabric feels comfortable, and the overall finishing is quite nice.' },
  { name: 'Sushil Parmar', rating: 5, text: 'Sleepino has a nice collection of bedsheets, and this one is a good choice for everyday use. The design is attractive, the finishing looks neat, and the overall quality seems good for the price.' },
  { name: 'Pushkar raj Makhijani', rating: 5, text: 'I am really happy with the quality of the bedsheet from Sleepino.' },
]
