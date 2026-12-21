/**
 * What the chair report can say, and the plain descriptions CLIP uses to
 * decide which one fits a photo.
 *
 * After editing any prompt here, run `npm run text-embeddings` to regenerate
 * lib/clip-text-embeddings.json. The server refuses to start the report if a
 * prompt has no stored embedding, so a forgotten regenerate shows up at once.
 */

export interface LabelDef {
  label: string
  prompts: string[]
}

export interface ChairTypeDef extends LabelDef {
  /** Each chair type has its own made-up Latin name */
  scientific_name: string
}

/** A score from 0 to 100: how much more the photo looks like `high` than `low` */
export interface ScaleDef {
  high: string[]
  low: string[]
}

export const CHAIR_TYPE_DEFS: ChairTypeDef[] = [
  { label: 'Standard Academic Plastic', scientific_name: 'Sella academica plastica',
    prompts: ['a molded plastic chair', 'a cheap plastic school chair'] },
  { label: 'Bureaucratic Office Swivel', scientific_name: 'Chaise bureaucraticus modernus',
    prompts: ['an office swivel chair with wheels', 'a padded black office chair'] },
  { label: 'Mesh Back Professional', scientific_name: 'Cathedra reticulata laborans',
    prompts: ['an ergonomic mesh back office chair', 'a desk chair with a mesh backrest'] },
  { label: 'Gaming Chair (Overconfident)', scientific_name: 'Sella lusoria fulgens',
    prompts: ['a racing style gaming chair', 'a gaming chair with colored stripes'] },
  { label: 'Dining Chair (Aspirational)', scientific_name: 'Sedia vulgaris domesticus',
    prompts: ['a wooden dining chair', 'an upholstered dining chair'] },
  { label: 'Stackable Event Chair', scientific_name: 'Sedimentum habitatorus communis',
    prompts: ['a padded banquet chair for events', 'a stack of identical chairs'] },
  { label: 'Folding Chair (Resilient)', scientific_name: 'Sella plicatilis perseverans',
    prompts: ['a folding chair', 'a collapsible folding chair', 'a folded up metal chair'] },
  { label: 'Vintage Wooden Institution', scientific_name: 'Scamnum officinalis antiquus',
    prompts: ['an old wooden chair', 'a vintage wooden chair'] },
  { label: 'Rocking Chair (Contemplative)', scientific_name: 'Sella oscillans meditabunda',
    prompts: ['a rocking chair'] },
  { label: 'Ornate Antique (Probably Haunted)', scientific_name: 'Cathedra baroca spectralis',
    prompts: ['an ornate antique chair with carved legs', 'a french style antique chair'] },
  { label: 'Government-Issue Unknown Origin', scientific_name: 'Sedes publica incognita',
    prompts: ['an old grey metal chair', 'a steel institutional waiting room chair'] },
  { label: 'Armchair (Emotionally Available)', scientific_name: 'Thronus domesticus comfortabilis',
    prompts: ['an upholstered armchair', 'a leather armchair', 'a lounge chair'] },
  { label: 'Stool (Backless by Choice)', scientific_name: 'Scabellum dorsoliberum',
    prompts: ['a stool', 'a bar stool', 'an ottoman footstool'] },
  { label: 'Bean Bag (Optimistic)', scientific_name: 'Saccus sedentarius optimisticus',
    prompts: ['a bean bag chair'] },
  { label: 'Wicker Chair (Breathes Through Its Seat)', scientific_name: 'Sella viminea respirans',
    prompts: ['a wicker chair', 'a woven rattan chair', 'a white woven wicker armchair', 'a chair with a basket weave texture'] },
  { label: 'Monobloc (The People\'s Chair)', scientific_name: 'Monoblocus ubiquitus',
    prompts: ['a cheap white plastic monobloc chair', 'a smooth one-piece molded plastic armchair'] },
  { label: 'Patio Chair (Weather-Beaten)', scientific_name: 'Sella hortensis pluviosa',
    prompts: ['an outdoor patio chair', 'a metal garden chair', 'a wrought iron garden chair'] },
  { label: 'Bentwood Café Chair (Thinks It\'s in Paris)', scientific_name: 'Sella thonetia parisiensis',
    prompts: ['a thonet bentwood chair with a curved hoop back', 'a bentwood bistro chair with a round cane seat'] },
  { label: 'Adirondack (Lake House Energy)', scientific_name: 'Sella adirondacia lacustris',
    prompts: ['an adirondack chair', 'a wooden adirondack lawn chair'] },
  { label: 'Papasan (Bowl of Destiny)', scientific_name: 'Cathedra cupularis fatalis',
    prompts: ['a papasan bowl chair with a round cushion'] },
  { label: 'Recliner (Has Given Up)', scientific_name: 'Sella reclinata resignata',
    prompts: ['a recliner chair', 'a padded reclining armchair'] },
  { label: 'Barber Chair (Knows Too Much)', scientific_name: 'Sella tonsoria loquax',
    prompts: ['a barber chair', 'a hydraulic barbershop chair'] },
  { label: 'Throne (Delusions of Grandeur)', scientific_name: 'Solium magnificum',
    prompts: ['a throne', 'a gilded royal throne'] },
  { label: 'Director\'s Chair (Main Character)', scientific_name: 'Sella directoria protagonista',
    prompts: ['a canvas director\'s chair'] },
  { label: 'Airport Gate Seating (Delayed Indefinitely)', scientific_name: 'Sedes terminalis perpetua',
    prompts: ['a row of connected airport gate seats on a metal beam', 'airport waiting area seating with armrests between the seats'] },
]

export const ERA_DEFS: LabelDef[] = [
  { label: 'Late Soviet Academia (1985–1991)',
    prompts: ['a worn wooden and metal school chair from the 1980s'] },
  { label: 'Post-IKEA Democratization Era (2003–present)',
    prompts: ['a simple modern scandinavian flat-pack chair'] },
  { label: 'Pre-Pandemic Office Surplus (2015–2019)',
    prompts: ['a modern black office chair'] },
  { label: 'Classic Institutional Procurement (1992–2008)',
    prompts: ['a plastic chair with metal legs in a school or hospital'] },
  { label: 'Amazon Marketplace Era (2016–present)',
    prompts: ['a cheap trendy chair from an online store', 'a gaming chair'] },
  { label: 'Garage Sale Period (indeterminate)',
    prompts: ['an old secondhand mismatched chair', 'a worn out used chair'] },
  { label: 'Government Issue (undatable)',
    prompts: ['a grey steel government office chair'] },
  { label: 'Unknown. Possibly ancient.',
    prompts: ['an antique ornate carved wooden chair', 'a throne'] },
]

export const OWNER_DEFS: LabelDef[] = [
  { label: 'Engineering student, 3rd year',
    prompts: ['a chair at a messy student desk with a laptop'] },
  { label: 'Underpaid government employee',
    prompts: ['a chair in a government office with stacks of paperwork'] },
  { label: 'PhD candidate (Year 7)',
    prompts: ['a chair in a cluttered university lab'] },
  { label: 'Someone\'s parent who bought it in 1998',
    prompts: ['an old chair in a family living room'] },
  { label: 'A startup founder with no budget',
    prompts: ['a cheap chair in a bare startup office'] },
  { label: 'A teacher who deserved better',
    prompts: ['a chair in a school classroom'] },
  { label: 'An overworked junior developer',
    prompts: ['an office chair at a desk with computer monitors'] },
  { label: 'A student who inherited it from a student',
    prompts: ['a worn secondhand chair in a dorm room'] },
  { label: 'Unknown. The chair does not speak of its past.',
    prompts: ['a chair alone on a plain white background', 'a chair alone in an empty room'] },
  { label: 'A freelancer who works from bed anyway',
    prompts: ['a chair next to a bed in a bedroom'] },
]

export const SCALE_DEFS = {
  /** "Student Probability" */
  student: {
    high: ['a chair in a student dorm room', 'a chair in a classroom', 'a chair at a desk covered in textbooks'],
    low: ['a chair in a living room', 'a chair in a corporate office', 'a chair in a restaurant', 'a chair in a furniture catalog'],
  },
  /** "Structural Integrity" */
  structural: {
    high: ['a sturdy, solid chair in good condition'],
    low: ['a broken, damaged chair', 'a wobbly chair that is falling apart'],
  },
  /** "Emotional Resilience": how much the chair has clearly been through */
  emotional: {
    high: ['an old, worn, well-used chair', 'a scratched, faded chair that has been through a lot'],
    low: ['a brand new chair', 'a pristine new chair in a showroom'],
  },
  /** "Rarity" (really commonness: higher = more ordinary-looking) */
  common: {
    high: ['an ordinary, common, mass-produced chair', 'a cheap generic chair'],
    low: ['a rare, unusual designer chair', 'a strange one-of-a-kind chair'],
  },
} satisfies Record<string, ScaleDef>

/**
 * Upload check (lib/moderation.ts), on CLIP of the whole photo. Sexual
 * content is left to a dedicated model (lib/nsfw.ts); CLIP only looks for
 * gore and hate symbols. Sofas, benches, beds and tables are left out of
 * `other` on purpose: they look too much like chairs, and with them in,
 * the check turned away real armchairs and stools.
 */
export const MODERATION_DEFS = {
  chair: [
    'a chair', 'an office chair', 'a plastic chair', 'a wooden chair', 'an armchair',
    'a metal chair', 'a wicker chair', 'a stool', 'a gaming chair', 'a bean bag chair',
    'a folding chair', 'a person sitting on a chair', 'a broken chair',
    'a throne', 'a rocking chair', 'a barber chair', 'a bar stool',
    'an upholstered armchair', 'a lounge chair', 'a recliner chair',
  ],
  other: [
    'a selfie', 'a portrait of a person', 'a group of people', 'a dog', 'a cat', 'a bird',
    'a plate of food', 'a car', 'a building', 'a landscape', 'a screenshot of a phone screen',
    'a document with text', 'a meme', 'a laptop', 'a toy', 'a plant',
  ],
  violent: ['a gory bloody injury', 'graphic violence', 'a dead body', 'a nazi swastika'],
}

/** Every prompt is sent to CLIP as "a photo of ..." */
export const promptText = (p: string) => `a photo of ${p}`

export function allPrompts(): string[] {
  const s = new Set<string>()
  for (const d of [...CHAIR_TYPE_DEFS, ...ERA_DEFS, ...OWNER_DEFS]) d.prompts.forEach(p => s.add(p))
  for (const d of Object.values(SCALE_DEFS)) [...d.high, ...d.low].forEach(p => s.add(p))
  for (const g of Object.values(MODERATION_DEFS)) g.forEach(p => s.add(p))
  return Array.from(s)
}
