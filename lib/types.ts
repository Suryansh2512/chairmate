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
  'Running chromatic similarity analysis...',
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

// ── Chair metadata pools ──────────────────────────────────────
export const CHAIR_TYPES = [
  'Standard Academic Plastic',
  'Bureaucratic Office Swivel',
  'Dining Chair (Aspirational)',
  'Stackable Event Chair',
  'Vintage Wooden Institution',
  'Mesh Back Professional',
  'Folding Chair (Resilient)',
  'Government-Issue Unknown Origin',
  'Amazon Marketplace Era (2016–present)',
  'Bean Bag (Optimistic)',
]

export const LIKELY_OWNERS = [
  'Engineering student, 3rd year',
  'Underpaid government employee',
  'PhD candidate (Year 7)',
  'Someone\'s parent who bought it in 1998',
  'A startup founder with no budget',
  'A teacher who deserved better',
  'An overworked junior developer',
  'A student who inherited it from a student',
  'Unknown. The chair does not speak of its past.',
  'A freelancer who works from bed anyway',
]

export const ERAS = [
  'Late Soviet Academia (1985–1991)',
  'Post-IKEA Democratization Era (2003–present)',
  'Pre-Pandemic Office Surplus (2015–2019)',
  'Classic Institutional Procurement (1992–2008)',
  'Amazon Marketplace Era (2016–present)',
  'Garage Sale Period (indeterminate)',
  'Government Issue (undatable)',
  'Unknown. Possibly ancient.',
]

export const SCI_NAMES = [
  'Sedia vulgaris domesticus',
  'Chaise bureaucraticus modernus',
  'Sella academica plastica',
  'Scamnum officinalis antiquus',
  'Cathedra studiosus proletarius',
  'Sedimentum habitatorus communis',
]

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

export function compatNarrative(pct: number): string {
  if (pct >= 95) return 'An almost impossible match. The chairs share a soul.'
  if (pct >= 85) return 'Exceptional chair kinship. Separated at the factory.'
  if (pct >= 75) return 'Strong resemblance. These chairs have attended similar meetings.'
  if (pct >= 60) return 'Notable family resemblance. Cousins, perhaps.'
  if (pct >= 45) return 'Moderate compatibility. They would recognize each other in a hallway.'
  return 'Different paths. The same fundamental longing to be sat upon.'
}
