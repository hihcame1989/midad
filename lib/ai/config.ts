// Single source of truth for the model and every AI feature limit.
export const AI_MODEL_ID = 'anthropic/claude-sonnet-5.6'

export const AI_LIMITS = {
  dailyRequests: 40,
  proofreadChars: 12000,
  rewriteChars: 12000,
  templateTopicChars: 160,
  templateAudienceChars: 160,
  templateDetailsChars: 1200,
  voiceSampleChars: 1200,
  voiceSamplesMax: 5,
  voicePromptChars: 4000,
  proofreadOutputTokens: 3000,
  rewriteOutputTokens: 3000,
  templateOutputTokens: 3000,
} as const

export const REWRITE_TONES = [
  { value: 'formal', label: 'رسمي', hint: 'فصحى رصينة تناسب العمل والمراسلات' },
  { value: 'friendly', label: 'ودّي', hint: 'قريب من القارئ وبجمل خفيفة' },
  { value: 'concise', label: 'مختصر', hint: 'أقل كلمات وأوضح معنى' },
  { value: 'persuasive', label: 'مقنع', hint: 'فكرة أقوى ونهاية مؤثرة' },
] as const

export type RewriteTone = (typeof REWRITE_TONES)[number]['value']

export function isRewriteTone(value: string): value is RewriteTone {
  return REWRITE_TONES.some((tone) => tone.value === value)
}

export const TEMPLATE_KINDS = [
  { value: 'article', label: 'مقال', hint: 'مقدمة وفقرات وخاتمة' },
  { value: 'email', label: 'رسالة بريد', hint: 'تحية وطلب وخاتمة مهذبة' },
  { value: 'report', label: 'تقرير', hint: 'أقسام وعناوين وتوصيات' },
  { value: 'post', label: 'منشور', hint: 'فكرة واحدة ودعوة للتفاعل' },
  { value: 'story', label: 'قصة قصيرة', hint: 'مشهد وتوتر ونهاية' },
] as const

export type TemplateKind = (typeof TEMPLATE_KINDS)[number]['value']

export function isTemplateKind(value: string): value is TemplateKind {
  return TEMPLATE_KINDS.some((template) => template.value === value)
}

export const TONE_INSTRUCTIONS: Record<RewriteTone, string> = {
  formal: 'فصحى رسمية رصينة تناسب المراسلات والمستندات المهنية، بجمل واضحة ومباشرة.',
  friendly: 'ودّية قريبة من القارئ، بجمل خفيفة ودافئة مع بقاء اللغة سليمة.',
  concise: 'مختصرة ومركّزة؛ احذف الحشو والتكرار وأبقِ المعنى كاملاً في أقل عدد ممكن من الكلمات.',
  persuasive: 'مقنعة ومؤثرة؛ ابدأ بالفكرة الأقوى واختم بدعوة واضحة، دون مبالغة أو ادعاءات غير موجودة في النص.',
}

export const TEMPLATE_INSTRUCTIONS: Record<TemplateKind, string> = {
  article:
    'اكتب مقالاً قصيراً مترابطاً: عنوان جاذب، مقدمة تطرح الفكرة، ثم فقرات تطوّرها بأمثلة، وخاتمة تخلص إلى نتيجة.',
  email:
    'اكتب رسالة بريد واضحة: تحية مناسبة، فقرة افتتاحية تذكر سبب الرسالة، ثم لبّ الطلب في فقرة أو فقرتين، وخاتمة مهذبة مع توقيع.',
  report:
    'اكتب تقريراً منظماً: عنوان، مقدمة قصيرة، ثم أقسام بعناوين فرعية واضحة (الوضع الحالي، التفاصيل، التوصيات)، وخاتمة موجزة.',
  post:
    'اكتب منشوراً قصيراً لوسائل التواصل: جملة افتتاحية تلفت الانتباه، فكرة واحدة مركزية، ونهاية بدعوة للتفاعل.',
  story:
    'اكتب قصة قصيرة: بداية تشد القارئ، شخصية ومشهد واضحان، ثم توتر أو تحوّل، ونهاية خفيفة تترك أثراً.',
}
