export interface ChairRecord {
  id: string
  image_url: string
  country: string
  country_flag: string
  chair_type: string
  rarity_score: number
  likely_owner: string
  student_prob: number
  structural_score: number
  emotional_score: number
  era: string
  scientific_name: string
  uploaded_at: string
  /** Photographer credit for starter chairs imported from Wikimedia Commons */
  credit?: string | null
  /** Link to the photo's Wikimedia Commons page (author, license) */
  credit_url?: string | null
  /** Optional public name the uploader typed (lib/ownerName.ts checks it) */
  owner_name?: string | null
}

export interface UploadResponse {
  chair: ChairRecord
  matches: MatchedChair[]
  compatibility: number
  narrative: string
  connection_msg: string
}

export interface MatchedChair extends ChairRecord {
  similarity: number
}

// ── Loading messages ──────────────────────────────────────────
export const LOADING_MSGS = [
  'Analyzing lumbar support profile...',
  'Consulting the Global Chair Registry...',
  'Detecting engineering-student furniture signatures...',
  'Comparing plastic density coefficients...',
  'Searching for your seated soulmate...',
  'Measuring emotional resilience of armrests...',
  'Cross-referencing with 47 national chair databases...',
  'Evaluating structural integrity under academic stress...',
  'Identifying country of manufacture...',
  'Comparing shape, style and material...',
  'Detecting signs of long-term commitment to this chair...',
  'Consulting the Bureau of Chair Affairs...',
  'Mapping global chair migration patterns...',
  'Performing existential load-bearing assessment...',
  'Triangulating your chair\'s closest living relatives...',
  'The algorithm is feeling something right now...',
  'Isolating the soul of this chair...',
]

// ── Connection messages ───────────────────────────────────────
export const CONNECTION_MSGS = [
  'You and someone in {country} have unknowingly attended the same chair meeting.',
  'Divided by borders. United by identical armrests.',
  'Two chairs. One destiny. Multiple time zones.',
  'Your chairs have never met. But they would understand each other.',
  'Somewhere in {country}, a stranger sits exactly as you do.',
  'The chair recognizes no borders. The chair simply is.',
  'Scientists call this "furniture entanglement." We call it fate.',
  'You are not alone. You have never been alone. You had a chair in common all along.',
]

export function pickConnectionMsg(country: string): string {
  const t = CONNECTION_MSGS[Math.floor(Math.random() * CONNECTION_MSGS.length)]
  return t.replace('{country}', country)
}

// Chair types, eras and owners live in lib/reportPrompts.ts with the
// descriptions CLIP uses to choose them.

export const COUNTRIES = [
  { code: 'IN', name: 'India',         flag: '🇮🇳' },
  { code: 'PL', name: 'Poland',        flag: '🇵🇱' },
  { code: 'BR', name: 'Brazil',        flag: '🇧🇷' },
  { code: 'DE', name: 'Germany',       flag: '🇩🇪' },
  { code: 'PH', name: 'Philippines',   flag: '🇵🇭' },
  { code: 'NG', name: 'Nigeria',       flag: '🇳🇬' },
  { code: 'MX', name: 'Mexico',        flag: '🇲🇽' },
  { code: 'TR', name: 'Turkey',        flag: '🇹🇷' },
  { code: 'ID', name: 'Indonesia',     flag: '🇮🇩' },
  { code: 'EG', name: 'Egypt',         flag: '🇪🇬' },
  { code: 'VN', name: 'Vietnam',       flag: '🇻🇳' },
  { code: 'AR', name: 'Argentina',     flag: '🇦🇷' },
  { code: 'CN', name: 'China',         flag: '🇨🇳' },
  { code: 'RU', name: 'Russia',        flag: '🇷🇺' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'JP', name: 'Japan',         flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea',   flag: '🇰🇷' },
  { code: 'PK', name: 'Pakistan',      flag: '🇵🇰' },
  { code: 'BD', name: 'Bangladesh',    flag: '🇧🇩' },
  { code: 'GB', name: 'UK',            flag: '🇬🇧' },
]

export function rarityLabel(score: number): string {
  if (score >= 90) return 'Extremely Common (Tragic)'
  if (score >= 70) return 'Very Common'
  if (score >= 50) return 'Common'
  if (score >= 30) return 'Somewhat Rare'
  if (score >= 10) return 'Rare'
  return 'Singular. Historic. Irreplaceable.'
}

// Below this compatibility the result screen adds a note from the analysts.
// The registry is still small, so most chairs only find distant relatives.
export const WEAK_MATCH_BELOW = 60

export const WEAK_MATCH_NOTES = [
  "The registry is still young. Your chair's true soulmate has not signed up yet.",
  'This is a distant cousin, not a twin. The perfect match is probably still sitting in someone\'s living room.',
  'Our analysts are certain this is a chair. They are less certain about this match.',
  'Your chair is ahead of its time. The registry will catch up.',
  'The algorithm did its best with the chairs it knows. It would like to meet more chairs.',
  'Close, but no armrest. Your chair deserves better, and better is on its way.',
]

/** Pick a note for a chair. The same chair always gets the same note. */
export function weakMatchNote(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return WEAK_MATCH_NOTES[Math.abs(h) % WEAK_MATCH_NOTES.length]
}

export function compatNarrative(pct: number): string {
  if (pct >= 95) return 'An almost impossible match. The chairs share a soul.'
  if (pct >= 85) return 'Exceptional chair kinship. Separated at the factory.'
  if (pct >= 75) return 'Strong resemblance. These chairs have attended similar meetings.'
  if (pct >= 60) return 'Notable family resemblance. Cousins, perhaps.'
  if (pct >= 45) return 'Moderate compatibility. They would recognize each other in a hallway.'
  return 'Different paths. The same fundamental longing to be sat upon.'
}
