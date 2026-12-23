export const PROJECT_KINDS = [
  { value: 'article', label: 'مقال' },
  { value: 'email', label: 'رسالة بريد' },
  { value: 'report', label: 'تقرير' },
  { value: 'post', label: 'منشور' },
  { value: 'story', label: 'قصة قصيرة' },
] as const

export type ProjectKind = (typeof PROJECT_KINDS)[number]['value']

export const PROJECT_LIMITS = {
  title: 120,
  description: 280,
  content: 60000,
} as const

export const MAX_PROJECTS_PER_USER = 100

export function isProjectKind(value: string): value is ProjectKind {
  return PROJECT_KINDS.some((kind) => kind.value === value)
}

export function kindLabel(kind: string) {
  return PROJECT_KINDS.find((item) => item.value === kind)?.label ?? 'مشروع'
}

export function countWords(text: string) {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

const dateFormatter = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatDate(date: Date) {
  return dateFormatter.format(date)
}

export type ProjectFormState = {
  status: 'idle' | 'saved' | 'error'
  message: string | null
  savedAt: string | null
}

export const initialProjectFormState: ProjectFormState = {
  status: 'idle',
  message: null,
  savedAt: null,
}

export const projectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
