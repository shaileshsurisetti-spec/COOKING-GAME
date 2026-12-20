import { ChevronRight, GraduationCap, UtensilsCrossed } from 'lucide-react'

export default function CountrySelector({ countries, onSelect }) {
  return (
    <main className="mx-auto max-w-4xl px-4 pt-8">
      <div className="text-center">
        <span className="badge border-2 border-gold/70 bg-gold/40 text-forest">
          <GraduationCap size={16} />
          Choose your culinary journey
        </span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-forest sm:text-5xl">
          Which cuisine will you master?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base font-medium text-forest/70">
          Pick a country and cook your way from foundational spices to full guided
          recipes — one delicious lesson at a time.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {countries.map((country) => (
          <button
            key={country.id}
            onClick={() => onSelect(country.id)}
            className="card group relative overflow-hidden p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:border-forest/40 hover:shadow-[0_12px_28px_rgba(21,55,13,0.18)] focus:outline-none focus:ring-4 focus:ring-forest/30"
          >
            <div className="flex items-start justify-between">
              <span className="text-6xl drop-shadow-sm transition-transform duration-200 group-hover:scale-110">
                {country.flag_emoji}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-cream transition-transform duration-200 group-hover:translate-x-1">
                <ChevronRight size={20} />
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-extrabold text-forest">{country.name}</h2>
            <p className="mt-1 font-display text-sm font-semibold italic text-sage">
              {country.tagline}
            </p>
            <p className="mt-3 text-sm font-medium leading-relaxed text-forest/70">
              {country.description}
            </p>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-bold text-forest/70">
                <span>
                  {country.completed_lessons}/{country.total_lessons} lessons
                </span>
                <span>{country.completion_percentage}%</span>
              </div>
              <div className="mt-1.5 h-3 overflow-hidden rounded-full border border-forest/15 bg-white">
                <div
                  className="h-full rounded-full bg-sage transition-all duration-700"
                  style={{ width: `${country.completion_percentage}%` }}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sage">
              <UtensilsCrossed size={14} />
              Start cooking
            </div>
          </button>
        ))}
      </div>
    </main>
  )
}
