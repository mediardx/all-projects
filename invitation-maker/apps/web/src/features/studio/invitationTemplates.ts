export const styles = [
  { id: 'photorealistic', label: 'Photorealistic' },
  { id: 'cartoon', label: 'Cartoon / Animated' },
  { id: 'illustrated', label: 'Illustrated / Painted' },
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'watercolor', label: 'Watercolor' },
  { id: 'vintage', label: 'Vintage / Retro' },
  { id: 'collage', label: 'Collage / Mixed media' },
] as const;

export type ArtStyle = typeof styles[number]['id'];

export const moods = ['Celebratory', 'Romantic', 'Playful', 'Elegant', 'Festive', 'Warm'] as const;
export type Mood = typeof moods[number];

export const photoTreatments = [
  { id: 'blend', label: 'Blend with the design' },
  { id: 'keep', label: 'Keep the whole photo' },
] as const;

export type PhotoTreatment = typeof photoTreatments[number]['id'];
export type EventDetails = {
  title: string;
  date: string;
  location: string;
  details: string;
  photoTreatment: PhotoTreatment;
};

export type InvitationTemplate = {
  id: string;
  theme: string;
  artwork: string;
  occasion: string;
  label: string;
  overline: string;
  event: Omit<EventDetails, 'details' | 'photoTreatment'>;
  artStyle: ArtStyle;
  artDirection: string;
};

export const templates: InvitationTemplate[] = [
  {
    id: 'botanical', theme: 'botanical', artwork: 'botanical', occasion: 'Wedding', label: 'Vow & Vine',
    overline: 'Together with their families', event: { title: 'Maya & Ellis', date: 'September 19', location: 'The Willow House' },
    artStyle: 'watercolor', artDirection: 'Paint a garden wedding invitation with cascading roses, jasmine and soft sage leaves on ivory paper. Pair the airy botanical artwork with graceful serif lettering and generous space around the names.',
  },
  {
    id: 'candlelight', theme: 'candlelight', artwork: 'candlelight', occasion: 'Dinner Party', label: 'After Hours',
    overline: 'An evening with friends', event: { title: 'Dinner at Eight', date: 'October 3 · 8:00 PM', location: '' },
    artStyle: 'photorealistic', artDirection: 'Create an intimate dinner invitation inspired by candlelit table settings, ripe figs and oxblood linen. Set the headline in an expressive italic serif and use warm cream lettering against burgundy.',
  },
  {
    id: 'confetti', theme: 'confetti', artwork: 'confetti', occasion: 'Birthday', label: 'Birthday Fête',
    overline: 'Come celebrate with us', event: { title: 'Clara turns 30', date: 'November 14 · 6:30 PM', location: '' },
    artStyle: 'vintage', artDirection: 'Design a birthday invitation around a candle-topped buttercream cake, peach streamers and cherry confetti. Use a high-spirited retro headline and clear, friendly type for the party details.',
  },
  {
    id: 'cloud', theme: 'cloud', artwork: 'cloud', occasion: 'Baby Shower', label: 'Blue Skies',
    overline: 'A little one is on the way', event: { title: 'Hello, Baby', date: 'May 16 · Sunday brunch', location: '' },
    artStyle: 'watercolor', artDirection: 'Illustrate a baby shower invitation with a patchwork hot-air balloon floating through powder-blue clouds. Keep the typography soft and the composition as airy as a storybook page.',
  },
  {
    id: 'gold', theme: 'gold', artwork: 'gold', occasion: 'Anniversary', label: 'Golden Years',
    overline: 'A toast to twenty-five years', event: { title: 'Priya & Dev', date: 'June 20', location: 'The Glasshouse' },
    artStyle: 'photorealistic', artDirection: 'Create a golden anniversary invitation with vintage champagne coupes, ivory ribbons and honey-colored light. Give the couple’s names a classic serif treatment on warm cream paper.',
  },
  {
    id: 'midnight', theme: 'midnight', artwork: 'midnight', occasion: 'Graduation', label: 'Starry Night',
    overline: 'Celebrate the class of 2027', event: { title: 'Here’s to Noor', date: 'May 29 · 7:00 PM', location: '' },
    artStyle: 'illustrated', artDirection: 'Design a graduation invitation with a mortarboard, a tied diploma and painted gold stars set against midnight blue. Give the graduate’s name the largest type on the card.',
  },
  {
    id: 'terracotta', theme: 'terracotta', artwork: 'terracotta', occasion: 'Housewarming', label: 'Open House',
    overline: 'Come see our new place', event: { title: 'Make Yourself at Home', date: 'July 10 · From 4:00 PM', location: '' },
    artStyle: 'illustrated', artDirection: 'Paint a welcoming terracotta doorway with potted plants for a housewarming invitation. Pair the warm plaster and olive tones with inviting, readable lettering.',
  },
  {
    id: 'blush', theme: 'blush', artwork: 'blush', occasion: 'Engagement', label: 'First Blush',
    overline: 'Please join us to celebrate', event: { title: 'Ava & Jules', date: 'August 21', location: 'The Rose Garden' },
    artStyle: 'photorealistic', artDirection: 'Create a romantic engagement invitation with gold rings, blush peonies and rose velvet. Keep the names prominent and the date and venue understated.',
  },
  {
    id: 'evergreen', theme: 'evergreen', artwork: 'evergreen', occasion: 'Holiday Party', label: 'Winter Gathering',
    overline: 'Drinks, bites and good company', event: { title: 'A Winter Toast', date: 'December 18 · 7:30 PM', location: '' },
    artStyle: 'vintage', artDirection: 'Create a holiday invitation with evergreen branches, red berries and tiny brass ornaments. Use traditional typography with cream ink on deep forest green.',
  },
  {
    id: 'first-birthday', theme: 'confetti', artwork: 'confetti', occasion: 'First Birthday', label: 'One Sweet Year',
    overline: 'A little party for a big milestone', event: { title: 'Ira turns one!', date: 'May 3 · 11:00 AM', location: 'The Garden Room' },
    artStyle: 'cartoon', artDirection: 'Design a playful first birthday invitation with buttercream cake, wavy streamers and a sunny apricot palette. Let the birthday child’s name and first milestone lead the card.',
  },
  {
    id: 'kids-birthday', theme: 'cloud', artwork: 'cloud', occasion: 'Kids Birthday', label: 'Up & Away',
    overline: 'An adventure is waiting', event: { title: 'Leo turns seven!', date: 'June 13 · 2:00 PM', location: 'Maple Park' },
    artStyle: 'cartoon', artDirection: 'Design a children’s birthday invitation inspired by a storybook balloon adventure. Use playful rounded lettering, open skies and a bright, easy-to-read party details area.',
  },
  {
    id: 'halloween', theme: 'halloween', artwork: 'halloween', occasion: 'Halloween', label: 'After Dark',
    overline: 'Costumes encouraged', event: { title: 'A Halloween Gathering', date: 'October 31 · 7:00 PM', location: 'The Amber Room' },
    artStyle: 'photorealistic', artDirection: 'Create a moody Halloween invitation with glowing pumpkins, black velvet ribbon and warm amber candlelight. Set the title in a dramatic serif with crisp cream details.',
  },
  {
    id: 'bridal-shower', theme: 'blush', artwork: 'botanical', occasion: 'Bridal Shower', label: 'In Full Bloom',
    overline: 'A garden brunch in her honor', event: { title: 'Celebrating Amara', date: 'April 18 · 11:30 AM', location: 'The Conservatory' },
    artStyle: 'watercolor', artDirection: 'Paint a bridal shower invitation with loose garden flowers on a blush and ivory palette. Use graceful lettering for the guest of honor and keep the brunch details light and open.',
  },
];

export const templateCategories = [
  'All', 'Wedding', 'First Birthday', 'Baby Shower', 'Kids Birthday', 'Halloween', 'Graduation',
  'Bridal Shower', 'Dinner Party', 'Birthday', 'Anniversary', 'Housewarming', 'Engagement', 'Holiday Party',
];

export const styleLabel = (style: ArtStyle) => styles.find((option) => option.id === style)?.label ?? style;

export function makePrompt(artDirection: string, event: EventDetails, style: ArtStyle, selectedMoods: Mood[], hasPhoto: boolean) {
  const eventLines = [
    'Event title: ' + (event.title.trim() || 'To be decided'),
    event.date.trim() && 'Date and time: ' + event.date.trim(),
    event.location.trim() && 'Location: ' + event.location.trim(),
    event.details.trim() && 'Additional details: ' + event.details.trim(),
  ];
  return [
    artDirection.trim(),
    'Style: ' + styleLabel(style),
    selectedMoods.length > 0 && 'Mood: ' + selectedMoods.join(', '),
    ...eventLines,
    hasPhoto && (event.photoTreatment === 'blend'
      ? 'Use the supplied photo as the main artwork and match its crop and tone to the design.'
      : 'Show the whole supplied photo without cropping or color effects.'),
  ].filter(Boolean).join('\n');
}
