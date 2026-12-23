'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'

export function SignOutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function handleSignOut() {
    setBusy(true)
    try {
      await authClient.signOut()
      router.replace('/')
    } finally {
      router.refresh()
      setBusy(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={() => void handleSignOut()}
      disabled={busy}
      className="h-10 rounded-xl px-3.5"
    >
      <LogOut className="size-4" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{busy ? 'جارٍ الخروج…' : 'تسجيل الخروج'}</span>
    </Button>
  )
}
