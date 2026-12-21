import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity'

/**
 * The optional name people can put on their chair. It is shown publicly
 * (result screen, gallery, other people's matches), so it is kept short
 * and plain: letters, spaces and . ' - only. That rules out links, emails,
 * phone numbers and emoji. Swear words are blocked in English (obscenity,
 * which also catches l33t spellings) and in common romanized Hindi/Urdu.
 */
export const OWNER_NAME_MAX = 30

// Real names that start like an English swear word
const SAFE_NAMES = [
  'shitij', 'shitiz', 'shitanshu', 'shital', 'harshit', 'dikshit', 'rakshit', 'akshit', 'parikshit',
  'analise', 'analia', 'analisa', 'anali', 'analy', 'fukuda',
]

const englishBuilt = englishDataset.build()
const english = new RegExpMatcher({
  ...englishBuilt,
  ...englishRecommendedTransformers,
  whitelistedTerms: [...(englishBuilt.whitelistedTerms ?? []), ...SAFE_NAMES],
})

// Long, distinctive words: blocked anywhere in the name
const HINDI_ANYWHERE = [
  'chutiya', 'chutia', 'chootiya', 'madarchod', 'maderchod', 'madharchod', 'behenchod', 'bhenchod',
  'benchod', 'bhanchod', 'bhosdi', 'bhosda', 'bhosadi', 'gaandu', 'harami', 'kutiya', 'jhaatu',
]
// Short words that also appear inside real names: blocked only as whole words
const HINDI_WORDS = [
  'bc', 'mc', 'bsdk', 'lund', 'gand', 'gandu', 'chod', 'chodu', 'kamina', 'kamine', 'saala', 'saali',
  'randi', 'tatti', 'chinal', 'lavde', 'lavda', 'lawda', 'lauda', 'laude', 'loda', 'lode',
]

// Built with new RegExp because tsconfig targets ES5, which rejects the u flag in literals
const ALLOWED = new RegExp("^[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]*$", 'u')
const NOT_LETTER = new RegExp('[^\\p{L}]+', 'gu')
const LOOKS_LIKE_LINK = /(www|\.\s*(com|in|net|org|io|co|me|app|xyz|link|ly|gg|tv)\b)/i

// "f u c k" style: join runs of single letters back into one word
function spacedOut(words: string[]): string {
  return words.map(w => (w.length === 1 ? w : ` ${w} `)).join('').trim()
}

export type NameCheck = { ok: true; name: string | null } | { ok: false; error: string }

export function checkOwnerName(raw: unknown): NameCheck {
  if (raw === undefined || raw === null) return { ok: true, name: null }
  if (typeof raw !== 'string') return { ok: false, error: 'That name could not be read.' }
  const name = raw.normalize('NFKC').replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').replace(/\s+/g, ' ').trim()
  if (name === '') return { ok: true, name: null }
  if (Array.from(name).length > OWNER_NAME_MAX) return { ok: false, error: `Names can be up to ${OWNER_NAME_MAX} characters.` }
  if (!ALLOWED.test(name) || LOOKS_LIKE_LINK.test(name)) {
    return { ok: false, error: 'Names can only use letters, spaces and . \' - (no links, numbers or emoji).' }
  }
  const lower = name.toLowerCase()
  const squashed = lower.replace(NOT_LETTER, '').replace(/(.)\1+/g, '$1')
  const words = lower.split(NOT_LETTER).filter(Boolean)
  if (english.hasMatch(name) || english.hasMatch(spacedOut(words)) ||
      HINDI_ANYWHERE.some(w => squashed.includes(w.replace(/(.)\1+/g, '$1'))) ||
      words.some(w => HINDI_WORDS.includes(w))) {
    return { ok: false, error: 'The chair registry is a family establishment. Please pick another name.' }
  }
  return { ok: true, name }
}
