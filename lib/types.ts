export interface Chair {
  id: string
  image_url: string
  country: string
  country_flag: string
  city?: string
  uploaded_at: string
  embedding?: number[]
  rarity_score: number
  chair_type: string
  likely_owner: string
  similarity?: number
}

export interface MatchResult {
  uploaded_chair: Chair
  matches: Chair[]
  compatibility: number
  analysis: ChairAnalysis
}

export interface ChairAnalysis {
  chair_type: string
  rarity_score: number
  structural_integrity: number
  emotional_weight: number
  student_probability: number
  era: string
  likely_owner: string
  scientific_classification: string
}

// Loading messages — deadpan serious
export const LOADING_MESSAGES = [
  "Analyzing lumbar support profile...",
  "Consulting the Global Chair Registry...",
  "Detecting engineering student furniture signatures...",
  "Comparing plastic density coefficients...",
  "Searching for your seated soulmate...",
  "Measuring emotional resilience of armrests...",
  "Cross-referencing with the International Chair Database...",
  "Calculating synthetic fiber thread count...",
  "Evaluating structural integrity under academic stress...",
  "Identifying country of manufacture...",
  "Running chromatic similarity analysis...",
  "Detecting signs of long-term commitment...",
  "Consulting the Bureau of Chair Affairs...",
  "Mapping global chair migration patterns...",
  "Isolating the soul of this chair...",
  "Performing existential load-bearing assessment...",
  "Triangulating your chair's closest living relatives...",
  "The algorithm is feeling something right now...",
]

// Witty connection messages
export const CONNECTION_MESSAGES = [
  "You and someone in {country} have unknowingly attended the same chair meeting.",
  "Divided by borders. United by identical armrests.",
  "Two chairs. One destiny. Multiple time zones.",
  "Your chairs have never met. But they would understand each other.",
  "Somewhere in {country}, a stranger sits exactly as you do.",
  "The chair recognizes no borders. The chair simply is.",
  "Scientists call this 'furniture entanglement.' We just call it fate.",
  "You are not alone. You have never been alone. You had a chair in common all along.",
]

// Country data (sample set for demo)
export const SAMPLE_COUNTRIES = [
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
]

export const CHAIR_TYPES = [
  'Standard Academic Plastic',
  'Bureaucratic Office Swivel',
  'Dining Chair (Aspirational)',
  'Stackable Event Chair',
  'Vintage Wooden Institution',
  'Mesh Back Professional',
  'Bean Bag (Optimistic)',
  'Folding Chair (Resilient)',
  'Gaming Chair (Delusional)',
  'Unknown Origin (Mysterious)',
]

export const LIKELY_OWNERS = [
  'Engineering student, 3rd year',
  'Underpaid government employee',
  'PhD candidate (Year 7)',
  'Someone\'s parent who bought it in 1998',
  'A startup founder with no budget',
  'A teacher who deserved better',
  'An overworked junior developer',
  'A freelancer who works from bed anyway',
  'A student who inherited it from a student',
  'Unknown. The chair does not speak of its past.',
]

export function getRarityLabel(score: number): string {
  if (score >= 90) return 'Extremely Common (Tragic)'
  if (score >= 70) return 'Very Common'
  if (score >= 50) return 'Common'
  if (score >= 30) return 'Somewhat Rare'
  if (score >= 10) return 'Rare'
  return 'Singular. One of a kind. Historic.'
}

export function getConnectionMessage(country: string): string {
  const msg = CONNECTION_MESSAGES[Math.floor(Math.random() * CONNECTION_MESSAGES.length)]
  return msg.replace('{country}', country)
}
