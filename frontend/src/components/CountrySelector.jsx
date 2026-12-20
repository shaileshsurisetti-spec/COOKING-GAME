import { ChevronRight, GraduationCap } from 'lucide-react'

/* ── Hand-drawn-style herb & spice doodles ── */
function HerbDoodle({ className }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="var(--sage)"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M40 72 C40 50 38 30 34 12" />
      <path d="M37 52 C28 48 22 40 22 30 C32 32 37 40 37 48" />
      <path d="M39 38 C48 34 54 26 54 16 C44 18 39 26 39 34" />
      <path d="M35 22 C30 16 30 8 34 2 C40 8 40 16 36 22" />
    </svg>
  )
}

function ChilliDoodle({ className }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="var(--ember)"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 14 q6 2 8 8" />
      <path d="M28 22 C44 22 62 34 58 52 C55 64 42 68 34 60 C26 52 24 36 28 22 z" />
      <path d="M20 14 q-4 6 2 9" />
      <circle cx="66" cy="18" r="4" stroke="var(--gold)" />
      <path d="M14 62 l4 6 M10 68 h8" stroke="var(--gold)" />
    </svg>
  )
}

function AniseDoodle({ className }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="var(--gold)"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <circle cx="40" cy="40" r="8" />
      <path d="M40 12 v12 M40 56 v12 M12 40 h12 M56 40 h12" />
      <path d="M20 20 l8 8 M52 52 l8 8 M60 20 l-8 8 M28 52 l-8 8" />
    </svg>
  )
}

/* ── Segmented progress: one segment per lesson ── */
function SegmentedProgress({ total, completed }) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-2.5 flex-1 rounded-full border-2 transition-colors duration-300 ${
            i < completed
              ? 'border-sage bg-sage'
              : i === completed
                ? 'border-gold bg-cream-light'
                : 'border-forest/15 bg-cream-light'
          }`}
        />
      ))}
    </div>
  )
}

export default function CountrySelector({ countries, onSelect }) {
  return (
    <main className="spice-pattern min-h-[calc(100vh-60px)]">
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:pt-14">
        {/* ── Hero ── */}
        <div className="relative text-center">
          <HerbDoodle className="absolute -left-4 -top-6 hidden h-20 w-20 -rotate-12 opacity-60 sm:block" />
          <ChilliDoodle className="absolute -right-4 -top-8 hidden h-20 w-20 rotate-12 opacity-60 sm:block" />
          <AniseDoodle className="absolute -right-10 top-24 hidden h-14 w-14 opacity-50 lg:block" />

          <span
            className="badge border-[1.5px] border-forest bg-gold text-forest"
            style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
          >
            <GraduationCap size={15} aria-hidden="true" />
            Choose your culinary journey
          </span>

          <h1 className="mx-auto mt-5 max-w-2xl text-4xl font-black leading-[1.06] text-forest sm:text-5xl md:text-6xl">
            Which cuisine will you master?
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-base font-medium leading-relaxed text-forest/65 sm:text-lg">
            Pick a country and cook your way from foundational spices to full
            guided recipes — one delicious lesson at a time.
          </p>
        </div>

        {/* ── Country cards ── */}
        <div className="mt-10 grid gap-6 pb-16 sm:grid-cols-2 sm:gap-8">
          {countries.map((country) => {
            const started = country.completed_lessons > 0
            const allDone = country.completed_lessons >= country.total_lessons
            return (
              <button
                key={country.id}
                onClick={() => onSelect(country.id)}
                className="card card-lift group relative flex flex-col p-6 text-left focus-visible:outline-none"
              >
                {/* Plate flag with rotating dashed ring */}
                <div className="relative mx-auto h-32 w-32 sm:h-36 sm:w-36">
                  <span className="absolute inset-0 rounded-full border-2 border-dashed border-forest/45 animate-spin-slow" />
                  <span className="absolute inset-2.5 flex items-center justify-center rounded-full border-[1.5px] border-forest bg-cream">
                    <span className="text-5xl leading-none transition-transform duration-300 group-hover:animate-wiggle sm:text-6xl">
                      {country.flag_emoji}
                    </span>
                  </span>
                </div>

                <h2 className="mt-5 text-center font-display text-3xl font-extrabold text-forest">
                  {country.name}
                </h2>
                <p className="mt-1 text-center text-sm font-medium italic text-sage-deep">
                  {country.tagline}
                </p>
                <p className="mt-3 text-center text-sm font-medium leading-relaxed text-forest/65">
                  {country.description}
                </p>

                {/* Segmented progress */}
                <div className="mt-auto pt-6">
                  <SegmentedProgress
                    total={country.total_lessons}
                    completed={country.completed_lessons}
                  />
                  <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-forest/60">
                    <span className="tabular-nums">
                      {country.completed_lessons} of {country.total_lessons} lessons
                    </span>
                    <span className="tabular-nums">
                      {country.completion_percentage}%
                    </span>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <span
                      className="badge border-[1.5px] border-forest bg-forest text-cream"
                      style={{ boxShadow: '0 3px 0 0 var(--forest-press)' }}
                    >
                      {allDone ? 'Review' : started ? 'Continue' : 'Start'}
                      <ChevronRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </main>
  )
}
