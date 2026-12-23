import { gateway } from 'ai'

import { AI_MODEL_ID } from './config'

// Calls go through Vercel AI Gateway, which authenticates automatically on Vercel
// and in v0 previews (OIDC). All model calls stay on the server.
export function aiModel() {
  return gateway(AI_MODEL_ID)
}
