export const PROOFREAD_CATEGORIES = ['spelling', 'grammar', 'punctuation'] as const
export type ProofreadCategory = (typeof PROOFREAD_CATEGORIES)[number]

export type ProofreadSuggestion = {
  id: string
  original: string
  correction: string
  explanation: string
  category: ProofreadCategory
  /** Character offset in the full document at request time, or -1 when not located. */
  position: number
  status: 'pending' | 'accepted' | 'rejected' | 'stale'
}

export const PROOFREAD_CATEGORY_LABELS: Record<ProofreadCategory, string> = {
  spelling: 'إملاء',
  grammar: 'نحو',
  punctuation: 'ترقيم',
}

/**
 * Finds where each suggestion's `original` sits in the text. Searches forward from
 * a moving cursor first so repeated phrases map to distinct occurrences.
 */
export function locateSuggestions(
  text: string,
  items: Array<{ original: string }>,
): number[] {
  let cursor = 0

  return items.map((item) => {
    if (!item.original) return -1
    let index = text.indexOf(item.original, cursor)
    if (index === -1) index = text.indexOf(item.original)
    if (index === -1) return -1
    cursor = index + item.original.length
    return index
  })
}

/**
 * Applies one suggestion to the current content, tolerating small shifts caused by
 * earlier accepted suggestions. Returns null when the original text is gone.
 */
export function acceptSuggestion(
  content: string,
  suggestion: Pick<ProofreadSuggestion, 'original' | 'correction' | 'position'>,
): { content: string; appliedAt: number; delta: number } | null {
  const { original, correction } = suggestion
  if (!original || original === correction) return null

  let appliedAt = suggestion.position
  if (appliedAt < 0 || content.slice(appliedAt, appliedAt + original.length) !== original) {
    appliedAt = content.indexOf(original)
  }
  if (appliedAt === -1) return null

  return {
    content: content.slice(0, appliedAt) + correction + content.slice(appliedAt + original.length),
    appliedAt,
    delta: correction.length - original.length,
  }
}

/**
 * Keeps remaining suggestion offsets valid after one replacement: items after the
 * edited span shift by the length delta, items inside it become unplaceable (-1).
 */
export function shiftSuggestion(
  suggestion: ProofreadSuggestion,
  appliedAt: number,
  originalLength: number,
  delta: number,
): ProofreadSuggestion {
  if (suggestion.status !== 'pending' || suggestion.position < 0 || delta === 0) return suggestion

  const changeEnd = appliedAt + originalLength
  if (suggestion.position >= changeEnd) {
    return { ...suggestion, position: suggestion.position + delta }
  }
  if (suggestion.position >= appliedAt) {
    return { ...suggestion, position: -1 }
  }
  return suggestion
}

/** Replaces every still-pending suggestion in one pass, working from the end of the text. */
export function acceptAllSuggestions(
  content: string,
  suggestions: ProofreadSuggestion[],
): { content: string; acceptedIds: string[]; staleIds: string[] } {
  const pending = suggestions
    .filter((item) => item.status === 'pending' && item.original !== item.correction)
    .sort((a, b) => b.position - a.position)

  let next = content
  const acceptedIds: string[] = []
  const staleIds: string[] = []

  for (const suggestion of pending) {
    if (suggestion.position < 0) {
      const found = next.indexOf(suggestion.original)
      if (found === -1) {
        staleIds.push(suggestion.id)
        continue
      }
      next =
        next.slice(0, found) + suggestion.correction + next.slice(found + suggestion.original.length)
      acceptedIds.push(suggestion.id)
      continue
    }

    const end = suggestion.position + suggestion.original.length
    if (next.slice(suggestion.position, end) !== suggestion.original) {
      staleIds.push(suggestion.id)
      continue
    }
    next = next.slice(0, suggestion.position) + suggestion.correction + next.slice(end)
    acceptedIds.push(suggestion.id)
  }

  return { content: next, acceptedIds, staleIds }
}
