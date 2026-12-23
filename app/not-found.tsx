import Link from 'next/link'
import { FileQuestion } from 'lucide-react'

import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-5">
      <main className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <FileQuestion className="size-5" aria-hidden="true" />
        </span>
        <h1 className="font-heading text-3xl font-bold text-balance">الصفحة ما هي موجودة</h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          يمكن الرابط تغيّر أو المشروع انحذف. ارجع للرئيسية أو افتح مشاريعك من لوحتك.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            size="lg"
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            الرئيسية
          </Button>
          <Button
            render={<Link href="/dashboard" />}
            nativeButton={false}
            variant="outline"
            size="lg"
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            مشاريعي
          </Button>
        </div>
      </main>
    </div>
  )
}
