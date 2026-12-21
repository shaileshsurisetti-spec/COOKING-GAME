import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, Flame, Heart, Star, Trophy, X, RefreshCw } from 'lucide-react'
import api from '../api.js'

/* ── Short count-up animation for numbers in pills ── */
function useCountUp(value, duration = 450) {
  const [display, setDisplay] = useState(value)
  const prev = useRef(value)

  useEffect(() => {
    const from = prev.current
    const to = value
    if (from === to) return
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(from + (to - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
      else prev.current = to
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  return display
}

/* ── Simple SVG pot-with-steam logo mark ── */
function PotLogo() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
      <path
        d="M8 18 h24 v10 a7 7 0 0 1 -7 7 H15 a7 7 0 0 1 -7 -7 z"
        className="fill-forest"
      />
      <path
        d="M6 18 h28"
        stroke="var(--forest)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M32 21 h3 a4 4 0 0 1 0 8 h-3"
        fill="none"
        stroke="var(--forest)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M14 12 q2.5 -4 0 -7 M20 13 q2.5 -5 0 -8 M26 12 q2.5 -4 0 -7"
        fill="none"
        stroke="var(--sage)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function TopBar({ progress, onBackToCountries, showBack, onProgressChange }) {
  const [showRefill, setShowRefill] = useState(false)
  const [refilling, setRefilling] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const hearts = progress?.hearts ?? 5
  const xp = progress?.xp ?? 0
  const streak = progress?.streak_days ?? 1
  const outOfHearts = hearts <= 0
  const lowHearts = hearts > 0 && hearts < 3

  const xpDisplay = useCountUp(xp)
  const streakDisplay = useCountUp(streak)
  const heartsDisplay = useCountUp(hearts)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleRefill = async () => {
    setRefilling(true)
    try {
      const updated = await api.refillHearts()
      onProgressChange(updated)
      setShowRefill(false)
    } catch (err) {
      console.error('Refill failed', err)
    } finally {
      setRefilling(false)
    }
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-200 ${
          scrolled
            ? 'border-gold bg-cream/90 backdrop-blur-md'
            : 'border-gold/60 bg-cream'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          {/* Left: logo mark + wordmark */}
          <div className="flex min-w-0 items-center gap-2.5">
            {showBack && (
              <button
                onClick={onBackToCountries}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-forest bg-cream-light text-forest transition-all duration-150 hover:bg-cream active:translate-y-0.5"
                style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
                aria-label="Back to countries"
              >
                <ChevronLeft size={20} />
              </button>
            )}
            {!showBack && <PotLogo />}
            <span className="truncate font-display text-lg font-extrabold tracking-tight text-forest sm:text-xl">
              Culinary Duo
            </span>
          </div>

          {/* Right: three pills */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Streak — Soft Gold */}
            <span
              className="badge border-[1.5px] border-forest bg-gold text-forest"
              style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
              title="Day streak"
            >
              <Flame size={15} className="text-ember" aria-hidden="true" />
              <span className="tabular-nums" aria-label={`${streak} day streak`}>
                {streakDisplay}
              </span>
            </span>

            {/* XP — Soft Gold */}
            <span
              className="badge border-[1.5px] border-forest bg-gold text-forest"
              style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
              title="Total XP"
            >
              <Star size={15} className="fill-forest text-forest" aria-hidden="true" />
              <span className="tabular-nums" aria-label={`${xp} XP`}>
                {xpDisplay} XP
              </span>
            </span>

            {/* Cook-Off wins — gold, desktop only */}
            <span
              className="badge hidden border-[1.5px] border-forest bg-gold text-forest sm:inline-flex"
              style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
              title="Cook-Off wins"
            >
              <Trophy size={15} className="text-forest" aria-hidden="true" />
              <span className="tabular-nums" aria-label={`${progress?.duels_won ?? 0} Cook-Off wins`}>
                {progress?.duels_won ?? 0}
              </span>
            </span>

            {/* Hearts — cream, ember heart when low */}
            <button
              onClick={() => outOfHearts && setShowRefill(true)}
              disabled={!outOfHearts}
              className={`badge border-[1.5px] border-forest transition-all duration-150 ${
                outOfHearts
                  ? 'cursor-pointer bg-cream-light animate-pulse'
                  : 'bg-cream-light cursor-default'
              } ${lowHearts ? 'ring-2 ring-ember/50' : ''}`}
              style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
              title={outOfHearts ? 'Out of hearts — tap to refill' : `${hearts} of 5 hearts`}
              aria-label={`${hearts} of 5 hearts${outOfHearts ? ', tap to refill' : ''}`}
            >
              <Heart
                size={15}
                className={hearts < 3 ? 'fill-ember text-ember' : 'fill-forest text-forest'}
                aria-hidden="true"
              />
              <span className="tabular-nums">
                {heartsDisplay}/5
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Refill hearts modal ── */}
      {showRefill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="refill-title"
        >
          <div className="card w-full max-w-sm animate-pop-in p-6 text-center">
            <button
              onClick={() => setShowRefill(false)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-forest/50 transition hover:bg-cream hover:text-forest"
              aria-label="Close refill dialog"
            >
              <X size={18} />
            </button>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-ember bg-cream">
              <Heart size={32} className="fill-ember text-ember" aria-hidden="true" />
            </div>
            <h2 id="refill-title" className="font-display text-2xl font-extrabold text-forest">
              Out of hearts
            </h2>
            <p className="mt-2 text-sm font-medium leading-relaxed text-forest/65">
              Refill to keep cooking — you're doing great. Every chef burns a
              dish now and then.
            </p>
            <button
              onClick={handleRefill}
              disabled={refilling}
              className="btn-primary mt-5 w-full"
            >
              <RefreshCw size={18} />
              {refilling ? 'Refilling…' : 'Refill to 5/5'}
            </button>
            <button
              onClick={() => setShowRefill(false)}
              className="mt-3 min-h-[44px] w-full text-sm font-semibold text-forest/55 underline-offset-4 transition hover:text-forest hover:underline"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </>
  )
}
