export type AiUsage = {
  used: number
  limit: number
  remaining: number
}

export type AiStreamHandlers = {
  onMeta?: (usage: AiUsage) => void
  onDelta?: (text: string) => void
}

export type AiStreamResult = { ok: true; text: string } | { ok: false; error: string }

export const AI_STREAM_INTERRUPTED = 'انقطع التوليد قبل اكتماله. جرّب مرة ثانية.'

/** Reads the NDJSON event stream returned by rewrite/template routes. */
export async function readAiStream(
  response: Response,
  handlers: AiStreamHandlers = {},
): Promise<AiStreamResult> {
  if (!response.ok) {
    let message = 'ما قدرنا نكمل الطلب الآن. جرّب مرة ثانية.'
    try {
      const data = await response.json()
      if (typeof data?.error === 'string') message = data.error
    } catch {
      // keep the generic Arabic message
    }
    return { ok: false, error: message }
  }

  if (!response.body) return { ok: false, error: AI_STREAM_INTERRUPTED }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let text = ''
  let finished = false
  let failure: string | null = null

  const handleLine = (line: string) => {
    if (!line.trim()) return
    let event: Record<string, unknown>
    try {
      event = JSON.parse(line)
    } catch {
      return
    }
    if (event.type === 'meta' && event.usage) handlers.onMeta?.(event.usage as AiUsage)
    if (event.type === 'delta' && typeof event.text === 'string') {
      text += event.text
      handlers.onDelta?.(event.text)
    }
    if (event.type === 'done') finished = true
    if (event.type === 'error') failure = typeof event.message === 'string' ? event.message : AI_STREAM_INTERRUPTED
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      lines.forEach(handleLine)
    }
    buffer += decoder.decode()
    if (buffer.trim()) handleLine(buffer)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, error: 'تم إيقاف التوليد.' }
    }
    return { ok: false, error: AI_STREAM_INTERRUPTED }
  }

  if (failure) return { ok: false, error: failure }
  if (!finished) return { ok: false, error: AI_STREAM_INTERRUPTED }
  return { ok: true, text }
}

export async function fetchAiUsage(): Promise<AiUsage | null> {
  try {
    const response = await fetch('/api/ai/usage', { cache: 'no-store' })
    if (!response.ok) return null
    const data = await response.json()
    return data?.usage ?? null
  } catch {
    return null
  }
}
