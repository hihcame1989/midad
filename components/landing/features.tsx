import { LayoutTemplate, PenLine, SpellCheck, type LucideIcon } from 'lucide-react'

import { content, type FeatureIcon } from '@/lib/content'

const icons: Record<FeatureIcon, LucideIcon> = {
  spellcheck: SpellCheck,
  pen: PenLine,
  templates: LayoutTemplate,
}

export function Features() {
  const { features } = content

  return (
    <section id="features" aria-labelledby="features-title">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-xs font-medium tracking-wide text-accent">{features.label}</p>
        <h2
          id="features-title"
          className="mt-3 max-w-2xl font-heading text-3xl leading-snug font-bold text-balance sm:text-4xl"
        >
          {features.title}
        </h2>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {features.items.map((item) => {
            const Icon = icons[item.icon]

            return (
              <article
                key={item.title}
                className="flex flex-col rounded-2xl border border-border bg-card p-6"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-semibold">{item.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
                <p className="mt-6 rounded-lg border border-border/70 bg-secondary/60 px-3 py-2 text-xs leading-relaxed text-secondary-foreground">
                  {item.example}
                </p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
