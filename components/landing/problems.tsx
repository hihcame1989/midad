import { content } from '@/lib/content'

export function Problems() {
  const { problems } = content

  return (
    <section
      id="problems"
      aria-labelledby="problems-title"
      className="border-y border-border bg-secondary/50"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="text-xs font-medium tracking-wide text-accent">{problems.label}</p>
          <h2
            id="problems-title"
            className="mt-3 font-heading text-3xl leading-snug font-bold text-balance sm:text-4xl"
          >
            {problems.title}
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
            {problems.intro}
          </p>
        </div>

        <ul className="divide-y divide-border border-t border-border">
          {problems.items.map((item) => (
            <li
              key={item.title}
              className="grid gap-1 py-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-6"
            >
              <h3 className="font-heading text-xl font-semibold">{item.title}</h3>
              <p className="leading-relaxed text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
