import { SignupForm } from '@/components/landing/signup-form'
import { content } from '@/lib/content'

export function CtaBand() {
  const { cta } = content

  return (
    <section id="start" aria-labelledby="cta-title" className="px-5 pb-20 sm:px-8">
      <div className="mx-auto w-full max-w-6xl rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-14">
          <div>
            <h2
              id="cta-title"
              className="font-heading text-3xl leading-snug font-bold text-balance sm:text-4xl"
            >
              {cta.title}
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-primary-foreground/80">
              {cta.body}
            </p>
          </div>

          <SignupForm ctaLabel={cta.button} variant="band" />
        </div>
      </div>
    </section>
  )
}
