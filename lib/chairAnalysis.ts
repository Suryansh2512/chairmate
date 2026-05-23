import { ChairAnalysis, CHAIR_TYPES, LIKELY_OWNERS } from './types'

/**
 * Generates a deterministic (but seemingly scientific) analysis of a chair.
 * In production, this could be powered by a vision LLM like GPT-4V.
 */
export function analyzeChair(imageHash: number): ChairAnalysis {
  const seed = Math.abs(imageHash)

  const chairTypeIndex = seed % CHAIR_TYPES.length
  const ownerIndex = Math.floor(seed / CHAIR_TYPES.length) % LIKELY_OWNERS.length

  const rarity_score = 20 + (seed % 80) // 20-99
  const structural_integrity = 30 + (seed % 65) // 30-94
  const emotional_weight = 10 + (seed % 85) // 10-94
  const student_probability = 25 + (seed % 70) // 25-94

  const eras = [
    'Late Soviet Academia (1985–1991)',
    'Post-IKEA Democratization Era (2003–present)',
    'Pre-Pandemic Office Surplus (2015–2019)',
    'Unknown. Possibly ancient.',
    'Classic Institutional Procurement (1992–2008)',
    'Amazon Marketplace Era (2016–present)',
    'Garage Sale Period (indeterminate)',
    'Government Issue (undatable)',
  ]

  const classifications = [
    'Sedia vulgaris domesticus',
    'Chaise bureaucraticus modernus',
    'Sella academica plastica',
    'Scamnum officinalis antiquus',
    'Cathedra studiosus proletarius',
    'Sedimentum habitatorus communis',
  ]

  return {
    chair_type: CHAIR_TYPES[chairTypeIndex],
    rarity_score,
    structural_integrity,
    emotional_weight,
    student_probability,
    era: eras[seed % eras.length],
    likely_owner: LIKELY_OWNERS[ownerIndex],
    scientific_classification: classifications[seed % classifications.length],
  }
}

/**
 * Generate a simple hash from a buffer for seeding our "analysis"
 */
export function hashBuffer(buf: Buffer): number {
  let hash = 0
  for (let i = 0; i < Math.min(buf.length, 1000); i++) {
    hash = ((hash << 5) - hash) + buf[i]
    hash = hash & hash // Convert to 32bit integer
  }
  return hash
}

/**
 * Returns a dramatic, emotionally weighted compatibility description
 */
export function getCompatibilityNarrative(score: number): string {
  if (score >= 95) return 'An almost impossible match. The chairs share a soul.'
  if (score >= 85) return 'Exceptional chair kinship. These two were separated at the factory.'
  if (score >= 75) return 'Strong resemblance. These chairs have attended similar meetings.'
  if (score >= 65) return 'Notable chair family resemblance. Cousins, perhaps.'
  if (score >= 50) return 'Moderate compatibility. They would recognize each other in a hallway.'
  if (score >= 35) return 'Distant chair relatives. They share a common ancestor.'
  return 'Different paths. But the same fundamental longing to be sat upon.'
}
