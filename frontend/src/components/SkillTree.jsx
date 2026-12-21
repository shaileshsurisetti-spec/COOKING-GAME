import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Lock, Swords } from 'lucide-react'

/* ── Smooth cubic path through measured node centers ── */
function toPath(pts) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x} ${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1]
    const p1 = pts[i]
    const dy = (p1.y - p0.y) * 0.5
    d += ` C ${p0.x} ${p0.y + dy}, ${p1.x} ${p1.y - dy}, ${p1.x} ${p1.y}`
  }
  return d
}

/* ── One lesson node on the path ── */
function LessonNode({ lesson, gIndex, onLessonClick, registerNode }) {
  const state = lesson.is_completed
    ? 'completed'
    : lesson.is_unlocked
      ? 'active'
      : 'locked'

  const typeIcon = lesson.lesson_type === 'quiz' ? '🥄' : '🍳'
  const pos = gIndex % 3 // 0 left · 1 center · 2 right

  const rowJustify =
    pos === 0 ? 'sm:justify-start' : pos === 1 ? 'sm:justify-center' : 'sm:justify-end'
  const groupDir = pos === 2 ? 'sm:flex-row-reverse' : 'sm:flex-row'

  const base =
    'relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] text-2xl transition-all duration-200 ease-tactile sm:h-[84px] sm:w-[84px]'

  const styles = {
    completed:
      'border-sage-deep bg-sage text-white shadow-[0_5px_0_0_var(--sage-press)] hover:-translate-y-0.5 cursor-pointer active:translate-y-1 active:shadow-none',
    active:
      'border-gold bg-forest text-cream shadow-[0_5px_0_0_var(--forest-press)] animate-pulse-ring hover:-translate-y-0.5 cursor-pointer active:translate-y-1 active:shadow-none',
    locked:
      'border-dashed border-forest/40 bg-cream text-forest/35 shadow-press-node-locked cursor-not-allowed',
  }

  const label = (
    <span
      className={`max-w-[190px] text-center text-sm font-semibold leading-tight sm:max-w-[220px] sm:text-left ${
        state === 'locked' ? 'text-forest/45' : 'text-forest'
      }`}
    >
      {lesson.title}
      {state === 'completed' && (
        <span className="mt-1 block text-xs font-bold text-sage-deep tabular-nums">
          ⭐ {lesson.xp_reward} XP
        </span>
      )}
    </span>
  )

  const node = (
    <span className="relative inline-flex shrink-0">
      {/* Active: floating Start bubble */}
      {state === 'active' && (
        <span
          className="absolute -top-11 left-1/2 z-20 -translate-x-1/2 animate-bob whitespace-nowrap rounded-full border-[1.5px] border-forest bg-gold px-3 py-1 text-xs font-extrabold text-forest"
          style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
          aria-hidden="true"
        >
          ⭐ Start
        </span>
      )}

      {/* Locked: tooltip */}
      {state === 'locked' && (
        <span
          role="tooltip"
          className="pointer-events-none absolute -top-10 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-forest px-3 py-1.5 text-[11px] font-semibold text-cream group-hover:block group-focus-within:block"
        >
          Finish the previous lesson first
        </span>
      )}

      <button
        ref={(el) => registerNode(lesson.id, el)}
        onClick={() => onLessonClick(lesson)}
        disabled={state === 'locked'}
        className={`${base} ${styles[state]}`}
        aria-label={`${lesson.title} — ${
          state === 'completed' ? 'completed' : state === 'active' ? 'ready to start' : 'locked'
        }`}
        title={state === 'locked' ? 'Finish the previous lesson first' : lesson.title}
      >
        {state === 'completed' ? (
          <Check size={34} strokeWidth={3.5} aria-hidden="true" />
        ) : state === 'active' ? (
          <span aria-hidden="true">{typeIcon}</span>
        ) : (
          <Lock size={26} strokeWidth={2.5} aria-hidden="true" />
        )}
      </button>
    </span>
  )

  return (
    <div className={`flex w-full justify-center ${rowJustify}`}>
      <div className={`group flex flex-col items-center gap-2.5 sm:gap-5 ${groupDir}`}>
        {node}
        {label}
      </div>
    </div>
  )
}

export default function SkillTree({ curriculum, onLessonClick, onSwitchCountry, onCookOff }) {
  const { country, units } = curriculum
  const containerRef = useRef(null)
  const nodeRefs = useRef(new Map())
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [points, setPoints] = useState([])

  // Flatten lessons with a global zig-zag index across units
  let counter = 0
  const indexedUnits = units.map((u) => ({
    ...u,
    lessons: u.lessons.map((l) => ({ ...l, gIndex: counter++ })),
  }))
  const flatLessons = indexedUnits.flatMap((u) => u.lessons)
  const lastCompleted = flatLessons.reduce(
    (acc, l, i) => (l.is_completed ? i : acc),
    -1,
  )

  const registerNode = useCallback((id, el) => {
    if (el) nodeRefs.current.set(id, el)
    else nodeRefs.current.delete(id)
  }, [])

  const measure = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const cRect = container.getBoundingClientRect()
    const pts = []
    for (const lesson of flatLessons) {
      const el = nodeRefs.current.get(lesson.id)
      if (!el) continue
      const r = el.getBoundingClientRect()
      pts.push({
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
        completed: lesson.is_completed,
      })
    }
    setSize({ w: cRect.width, h: cRect.height })
    setPoints(pts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curriculum])

  useLayoutEffect(() => {
    measure()
    const raf = requestAnimationFrame(measure)
    const t = setTimeout(measure, 350) // after webfonts settle
    document.fonts?.ready.then(measure).catch(() => {})
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
    }
  }, [measure])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  const fullPath = toPath(points)
  const donePath =
    lastCompleted >= 1 ? toPath(points.slice(0, lastCompleted + 1)) : ''

  const totalLessons = flatLessons.length
  const completedLessons = flatLessons.filter((l) => l.is_completed).length

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8">
      {/* ── Country header ── */}
      <div className="card overflow-hidden">
        <div className="bg-forest px-5 py-5 text-cream sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl" aria-hidden="true">
                {country.flag_emoji}
              </span>
              <div className="min-w-0">
                <h1 className="truncate font-display text-2xl font-extrabold">
                  {country.name}
                </h1>
                <p className="truncate text-sm font-medium text-cream/75">
                  {country.tagline}
                </p>
              </div>
            </div>
            <span
              className="badge shrink-0 border-[1.5px] border-gold bg-forest/40 text-gold tabular-nums"
              aria-label={`${completedLessons} of ${totalLessons} lessons complete`}
            >
              {completedLessons}/{totalLessons}
            </span>
          </div>
          <div
            className="mt-4 h-3 overflow-hidden rounded-full border border-cream/25 bg-forest/50"
            role="progressbar"
            aria-valuenow={country.completion_percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-sage transition-all duration-700 ease-tactile"
              style={{ width: `${country.completion_percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Cook-Off CTA: race an opponent at your level ── */}
      <button
        onClick={onCookOff}
        className="btn-gold mt-4 w-full justify-between px-5"
        aria-label="Start a Cook-Off race against a same-level opponent"
      >
        <span className="flex items-center gap-2">
          <Swords size={18} aria-hidden="true" />
          <span className="font-extrabold">Cook-Off</span>
        </span>
        <span className="text-xs font-semibold opacity-80">
          Race a chef at your level →
        </span>
      </button>

      {/* ── The winding path ── */}
      <div ref={containerRef} className="relative mt-10 pb-2">
        {/* SVG cubic-Bézier path behind the nodes */}
        <svg
          className="pointer-events-none absolute inset-0 z-0"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          aria-hidden="true"
        >
          {fullPath && (
            <path
              d={fullPath}
              fill="none"
              stroke="var(--forest)"
              strokeOpacity="0.35"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="12 14"
            />
          )}
          {donePath && (
            <path
              d={donePath}
              fill="none"
              stroke="var(--sage)"
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}
        </svg>

        {indexedUnits.map((unit) => {
          const unitDone = unit.lessons.filter((l) => l.is_completed).length
          return (
            <section key={unit.id} className="relative mb-12 last:mb-4">
              {/* Sticky gold unit banner */}
              <div
                className="sticky top-16 z-20 mb-10 rounded-2xl border-[1.5px] border-forest bg-gold px-4 py-3.5 sm:px-5"
                style={{ boxShadow: '0 4px 0 0 var(--forest)' }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-forest bg-forest font-display text-lg font-extrabold text-cream tabular-nums"
                    aria-hidden="true"
                  >
                    {unit.order_index}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <h2 className="font-display text-lg font-extrabold leading-tight text-forest sm:text-xl">
                        {unit.title}
                      </h2>
                      <span className="badge border-[1.5px] border-forest bg-cream-light text-xs text-forest tabular-nums">
                        {unitDone}/{unit.lessons.length}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium leading-snug text-forest/75 sm:text-sm">
                      {unit.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Nodes */}
              <div className="relative z-10 flex flex-col gap-10 px-1 sm:gap-12">
                {unit.lessons.map((lesson) => (
                  <LessonNode
                    key={lesson.id}
                    lesson={lesson}
                    gIndex={lesson.gIndex}
                    onLessonClick={onLessonClick}
                    registerNode={registerNode}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>

      {/* ── Footer ── */}
      <div className="flex flex-col items-center gap-3 pb-10 pt-2">
        <span className="text-3xl" aria-hidden="true">
          {country.flag_emoji}
        </span>
        <p className="text-xs font-bold uppercase tracking-wider text-forest/50">
          {completedLessons === totalLessons
            ? `You've mastered every lesson in ${country.name}!`
            : `Finish all lessons to complete ${country.name}`}
        </p>
        <button
          onClick={onSwitchCountry}
          className="min-h-[44px] px-2 text-sm font-bold text-forest underline-offset-4 transition hover:underline"
        >
          ← Switch country
        </button>
      </div>
    </main>
  )
}
