import { aiErrorMessage } from './guard'
import type { AiUsageSnapshot } from './usage'

type StreamEvent =
  | { type: 'meta'; usage: AiUsageSnapshot }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string }

/**
 * Streams plain text as NDJSON lines so the client can show progressive output and
 * still receive a structured error event if the provider fails mid-stream.
 */
export function ndjsonTextStream(options: {
  textStream: AsyncIterable<string>
  usage: AiUsageSnapshot
  /** Reports an error captured by streamText's onError callback. */
  providerError?: () => unknown
  onError?: () => Promise<void> | void
}) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      }

      send({ type: 'meta', usage: options.usage })

      try {
        for await (const delta of options.textStream) {
          if (delta) send({ type: 'delta', text: delta })
        }

        const providerError = options.providerError?.()
        if (providerError) {
          await options.onError?.()
          send({ type: 'error', message: aiErrorMessage(providerError) })
        } else {
          send({ type: 'done' })
        }
      } catch (error) {
        await options.onError?.()
        send({ type: 'error', message: aiErrorMessage(error ?? options.providerError?.()) })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
