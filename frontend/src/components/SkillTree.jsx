import { Lock, Star, Check, ChefHat, Sparkles, Flag } from 'lucide-react'

function LessonNode({ lesson, onClick, index }) {
  const state = lesson.is_completed
    ? 'completed'
    : lesson.is_unlocked
      ? 'active'
      : 'locked'

  const offsets = ['self-start', 'self-center', 'self-end', 'self-center', 'self-start']
  const offset = offsets[index % offsets.length]

  const base =
    'relative flex h-20 w-20 items-center justify-center rounded-full border-4 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-forest/30'

  const styles = {
    completed:
      'bg-sage border-[#5C7458] text-white shadow-[0_6px_0_#4E6549] hover:-translate-y-0.5 cursor-pointer',
    active:
      'bg-forest border-[#0B2107] text-cream shadow-[0_6px_0_#0B2107] animate-pulse-ring hover:-translate-y-0.5 cursor-pointer',
    locked:
      'bg-white/60 border-forest/20 text-forest/35 shadow-[0_6px_0_rgba(21,55,13,0.08)] cursor-not-allowed',
  }

  const icon =
    state === 'completed' ? (
      <Check size={34} strokeWidth={3.5} />
    ) : state === 'active' ? (
      <Star size={34} strokeWidth={2.5} className="fill-gold text-gold" />
    ) : (
      <Lock size={28} strokeWidth={2.5} />
    )

  return (
    <div className={`flex flex-col items-center ${offset}`}>
      <button
        onClick={() => onClick(lesson)}
        disabled={state === 'locked'}
        className={`${base} ${styles[state]}`}
        aria-label={`${lesson.title} — ${state}`}
        title={lesson.title}
      >
        {icon}
      </button>
      <div className="mt-2 max-w-[160px] text-center">
        <p
          className={`text-xs font-bold leading-tight ${
            state === 'locked' ? 'text-forest/40' : 'text-forest'
          }`}
        >
          {lesson.title}
        </p>
        <p
          className={`badge mt-1 justify-center px-2 py-0.5 text-[11px] ${
            state === 'completed'
              ? 'bg-sage/20 text-sage'
              : 'bg-gold/50 text-forest'
          }`}
        >
          ⭐ {lesson.xp_reward} XP
        </p>
      </div>
    </div>
  )
}

export default function SkillTree({ curriculum, onLessonClick, onSwitchCountry }) {
  const { country, units } = curriculum
  const totalLessons = units.reduce((sum, u) => sum + u.lessons.length, 0)
  const completedLessons = units.reduce(
    (sum, u) => sum + u.lessons.filter((l) => l.is_completed).length,
    0,
  )

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8">
      <div className="card overflow-hidden">
        <div className="bg-forest px-6 py-5 text-cream">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{country.flag_emoji}</span>
              <div>
                <h1 className="text-2xl font-extrabold">{country.name}</h1>
                <p className="text-sm font-medium text-cream/75">{country.tagline}</p>
              </div>
            </div>
            <span className="badge border-2 border-gold bg-gold/20 text-gold">
              {completedLessons}/{totalLessons}
            </span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-cream/25">
            <div
              className="h-full rounded-full bg-sage transition-all duration-700"
              style={{
                width: `${country.completion_percentage}%`,
              }}
            />
          </div>
        </div>

        <div className="px-4 py-6 sm:px-6">
          {units.map((unit) => {
            const unitDone = unit.lessons.filter((l) => l.is_completed).length
            return (
              <section key={unit.id} className="mb-8 last:mb-2">
                {/* Unit milestone banner */}
                <div className="sticky top-[64px] z-10 mb-6 rounded-xl border-2 border-gold bg-gold px-4 py-3 shadow-[0_4px_12px_rgba(21,55,13,0.12)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles size={18} className="text-forest" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-forest/70">
                          Unit {unit.order_index}
                        </p>
                        <h2 className="font-display text-base font-extrabold text-forest sm:text-lg">
                          {unit.title}
                        </h2>
                      </div>
                    </div>
                    <span className="badge bg-forest text-cream">
                      {unitDone}/{unit.lessons.length}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-forest/75 sm:text-sm">
                    {unit.description}
                  </p>
                </div>

                {/* Winding path */}
                <div className="flex flex-col items-center gap-8">
                  {unit.lessons.map((lesson, idx) => (
                    <div key={lesson.id} className="flex flex-col items-center">
                      {idx > 0 && (
                        <div className="mb-1 h-6 w-1 rounded-full bg-forest/15" />
                      )}
                      <LessonNode lesson={lesson} onClick={onLessonClick} index={idx} />
                    </div>
                  ))}
                </div>
              </section>
            )
          })}

          {/* End of path */}
          <div className="flex flex-col items-center gap-2 pt-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-dashed border-forest/30 bg-white/60 text-forest/50">
              <Flag size={26} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-forest/50">
              Finish all lessons to complete {country.name}
            </p>
            <button onClick={onSwitchCountry} className="btn-secondary mt-3 text-sm">
              <ChefHat size={16} />
              Switch country
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
