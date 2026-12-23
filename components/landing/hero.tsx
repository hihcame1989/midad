import { CorrectionCard } from '@/components/landing/correction-card'
import { SignupForm } from '@/components/landing/signup-form'
import { content } from '@/lib/content'

export function Hero() {
  const { hero } = content

  return (
    <section id="top" className="relative">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-20 sm:pb-24 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="flex flex-col items-start">
          <p
            className="rise text-xs font-medium tracking-wide text-muted-foreground"
            style={{ animationDelay: '0ms' }}
          >
            <span
              className="me-2 inline-block size-1.5 rounded-full bg-accent align-middle"
              aria-hidden="true"
            />
            {hero.eyebrow}
          </p>

          <h1
            className="rise mt-5 font-heading text-4xl leading-[1.25] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.18]"
            style={{ animationDelay: '80ms' }}
          >
            {hero.titleLead}
            <br />
            <span className="text-primary">{hero.titleEmphasis}</span>
          </h1>

          <p
            className="rise mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground text-pretty"
            style={{ animationDelay: '160ms' }}
          >
            {hero.description}
          </p>

          <div
            id="signup"
            className="rise mt-8 w-full max-w-lg"
            style={{ animationDelay: '240ms' }}
          >
            <SignupForm ctaLabel={hero.cta} />
          </div>

          <ul
            className="rise mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
            style={{ animationDelay: '320ms' }}
          >
            {hero.trust.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="size-1 rounded-full bg-border" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rise" style={{ animationDelay: '140ms' }}>
          <CorrectionCard />
        </div>
      </div>
    </section>
  )
}
