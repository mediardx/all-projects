const words = (text: string) => text.toLowerCase().match(/[a-z']+/g) ?? []

/** Capitals, spacing and punctuation only. Used when the AI service is not available. */
export function tidy(text: string) {
  const clean = text.trim()
    .replace(/[ \t]+/g, ' ')
    .replace(/ ([,.!?])/g, '$1')
    .replace(/([,!?]|\.(?!\d))(?=[a-z])/gi, '$1 ')
    .replace(/\bi\b/g, 'I')
    .replace(/(^|[.!?]\s+|\n)([a-z])/g, (_match, before: string, letter: string) => before + letter.toUpperCase())
  return /[.!?]$/.test(clean) || !clean ? clean : clean + '.'
}

/** A correction may fix words, but it may not add to what the customer said. */
export function keepsMeaning(before: string, after: string) {
  const original = new Set(words(before))
  const result = words(after)
  const added = result.filter((word) => !original.has(word)).length
  return result.length > 0 && result.length <= words(before).length * 1.3 + 3 && added <= result.length * 0.35 + 1
}

// Next-line ideas used when the AI service is not available: [topic, happy line, unhappy line].
const lines: [RegExp, string, string][] = [
  [/deliver|courier|parcel|arriv|shipping|late/i,
    'It reached me in good shape, and I did not have to keep following up about the order.',
    'I was looking forward to using it, so a quicker delivery or a clearer update would have helped.'],
  [/colou?r|shade|print|design/i,
    'The shade looks lovely in my room and gives the whole bed a fresh, put-together feel.',
    'I had picked it to go with my room, so I wish the shade had been closer to what I saw online.'],
  [/size|fit|short|small|big|elastic|mattress/i,
    'It covers my bed neatly and I do not have to keep pulling the corners back into place.',
    'Please check the measurements against your mattress before ordering, because the fit was not what I hoped for.'],
  [/soft|fabric|cloth|material|cotton|microfib|thin|rough|smooth/i,
    'The fabric feels gentle against the skin, which makes a real difference at the end of a long day.',
    'I expected the fabric to feel a bit richer, and I hope this can be improved.'],
  [/stitch|quality|finish|tear|thread/i,
    'The stitching and finishing look neat, and it feels like something that was made with care.',
    'The finishing could be better, and I would suggest a closer quality check before it is packed.'],
  [/price|value|money|cost|worth|expensive|cheap/i,
    'For the price I paid, I feel I have made a sensible choice for my home.',
    'For this price I was expecting a little more, so I am not fully satisfied yet.'],
  [/sleep|comfort|warm|cosy|cozy|winter|heavy|light/i,
    'It has made my bedroom feel cosier, and settling in at night is more comfortable now.',
    'It was not as comfortable for me as I had hoped, especially for regular use.'],
]

const unhappy = /\b(not|no|never|bad|poor|worst|late|longer|delay\w*|thin|rough|different|disappoint\w*|damaged|torn|fade\w*|short|small|issue|problem|didn'?t|isn'?t|wasn'?t)\b/i

/** A fitting next sentence for what has been written so far, or nothing if the topic is unclear. */
export function suggestLine(text: string, rating: number) {
  const clauses = text.split(/[.!?\n]+/).filter((part) => part.trim())
  // The latest thing the customer wrote about decides what comes next.
  for (const clause of clauses.reverse()) {
    for (const [topic, happy, sad] of lines) {
      if (!topic.test(clause)) continue
      const line = unhappy.test(clause) || rating <= 2 ? sad : happy
      if (!text.includes(line)) return line
    }
  }
  return ''
}
