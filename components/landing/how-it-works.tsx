import { content } from '@/lib/content'

export function HowItWorks() {
  const { how } = content

  return (
    <section id="how" aria-labelledby="how-title" className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-xs font-medium tracking-wide text-accent">{how.label}</p>
        <h2
          id="how-title"
          className="mt-3 font-heading text-3xl leading-snug font-bold text-balance sm:text-4xl"
        >
          {how.title}
        </h2>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {how.steps.map((step) => (
            <li key={step.numeral} className="flex flex-col">
              <span className="grid size-10 place-items-center rounded-full border border-border bg-card font-heading text-base font-bold text-primary">
                {step.numeral}
              </span>
              <span className="my-5 h-px w-full bg-border" aria-hidden="true" />
              <h3 className="font-heading text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
