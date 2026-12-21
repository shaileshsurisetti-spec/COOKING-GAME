import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  X,
  Check,
  XCircle,
  Play,
  Pause,
  RotateCcw,
  ChefHat,
  Heart,
  Lightbulb,
  Timer,
  PartyPopper,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import api from '../api.js'

/* ═══════════════ helpers ═══════════════ */

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const now = ctx.currentTime
    const beep = (start, freq) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + start)
      gain.gain.exponentialRampToValueAtTime(0.4, now + start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + start)
      osc.stop(now + start + 0.4)
    }
    beep(0, 880)
    beep(0.4, 1174.66)
    beep(0.8, 1567.98)
    setTimeout(() => ctx.close(), 1600)
  } catch (e) {
    console.warn('Audio not available', e)
  }
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function useCountUp(value, duration = 800) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(value * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return display
}

/* ═══════════════ hand-written confetti (max 80 particles) ═══════════════ */

function ConfettiBurst({ trigger, count = 60, big = false }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!trigger) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const styles = getComputedStyle(document.documentElement)
    const colors = ['--gold', '--sage', '--forest']
      .map((v) => styles.getPropertyValue(v).trim())
      .filter(Boolean)

    const n = Math.min(count, 80)
    const cx = w / 2
    const cy = big ? h * 0.32 : h * 0.42
    const parts = Array.from({ length: n }, () => ({
      x: cx + (Math.random() - 0.5) * (big ? 300 : 170),
      y: cy + (Math.random() - 0.5) * 50,
      vx: (Math.random() - 0.5) * (big ? 10 : 7),
      vy: Math.random() * -9 - (big ? 5 : 3),
      w: 6 + Math.random() * 7,
      h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)],
    }))

    let raf
    let frame = 0
    const tick = () => {
      frame += 1
      ctx.clearRect(0, 0, w, h)
      let alive = false
      for (const p of parts) {
        p.vy += 0.28
        p.x += p.vx
        p.y += p.vy
        p.rot += p.vr
        if (p.y < h + 40) alive = true
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        ctx.restore()
      }
      if (alive && frame < 450) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [trigger, count, big])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[60]"
      style={{ width: '100%', height: '100%' }}
      aria-hidden="true"
    />
  )
}

/* ═══════════════ MCQ step ═══════════════ */

function McqStep({ step, onAnswer, hearts }) {
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [burst, setBurst] = useState(0)
  const options = useMemo(() => {
    try {
      return JSON.parse(step.options_json || '[]')
    } catch {
      return []
    }
  }, [step])

  const isCorrect = selected !== null && selected === step.correct_answer
  const letters = ['A', 'B', 'C', 'D', 'E', 'F']

  const handlePick = (opt) => {
    if (revealed) return
    setSelected(opt)
    setRevealed(true)
    const correct = opt === step.correct_answer
    if (correct) setBurst((b) => b + 1)
    onAnswer(correct)
  }

  return (
    <div className="animate-fade-up">
      <ConfettiBurst trigger={burst} count={26} />

      <span className="badge border-[1.5px] border-forest bg-cream-light text-xs text-forest/70">
        🥄 Quiz
      </span>
      <h2 className="mt-4 font-display text-[26px] font-bold leading-snug text-forest sm:text-[28px]">
        {step.prompt_text}
      </h2>

      <div className="mt-6 grid gap-3">
        {options.map((opt, i) => {
          const picked = selected === opt
          const showRight = revealed && opt === step.correct_answer
          const showWrong = revealed && picked && opt !== step.correct_answer
          return (
            <button
              key={opt}
              onClick={() => handlePick(opt)}
              disabled={revealed}
              className={`flex min-h-[56px] items-center gap-3.5 rounded-2xl border-[1.5px] px-4 py-3.5 text-left font-semibold transition-all duration-150 ease-tactile ${
                showRight
                  ? 'border-sage bg-sage/15 text-forest shadow-[0_4px_0_0_var(--sage-press)]'
                  : showWrong
                    ? 'animate-shake border-ember bg-ember/10 text-forest shadow-[0_4px_0_0_var(--ember-press)]'
                    : revealed
                      ? 'border-forest/10 bg-cream-light/60 text-forest/40'
                      : 'border-forest/25 bg-cream-light text-forest shadow-press-soft hover:-translate-y-0.5 hover:border-forest active:translate-y-1 active:shadow-none'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px] text-sm font-extrabold ${
                  showRight
                    ? 'border-sage bg-sage text-white'
                    : showWrong
                      ? 'border-ember bg-ember text-cream-light'
                      : 'border-forest/30 bg-cream text-forest'
                }`}
                aria-hidden="true"
              >
                {letters[i]}
              </span>
              <span className="flex-1">{opt}</span>
              {showRight && <Check size={22} className="shrink-0 text-sage-deep" strokeWidth={3} />}
              {showWrong && <XCircle size={22} className="shrink-0 text-ember" strokeWidth={2.5} />}
            </button>
          )
        })}
      </div>

      {revealed && (
        <div
          className={`mt-5 animate-pop-in rounded-2xl border-[1.5px] p-4 ${
            isCorrect ? 'border-sage bg-sage/10' : 'border-ember bg-ember/5'
          }`}
          role="status"
        >
          <div className="flex items-center gap-2 font-bold">
            {isCorrect ? (
              <>
                <Check size={20} className="text-sage-deep" strokeWidth={3} />
                <span className="text-forest">Correct!</span>
              </>
            ) : (
              <>
                <Heart size={17} className="fill-ember text-ember" />
                <span className="text-ember">
                  Not quite — {hearts} heart{hearts === 1 ? '' : 's'} left
                </span>
              </>
            )}
          </div>
          <div className="mt-2.5 flex gap-2.5 text-sm font-medium leading-relaxed text-forest/75">
            <ChefHat size={17} className="mt-0.5 shrink-0 text-sage" aria-hidden="true" />
            <span>{step.explanation}</span>
          </div>
          {step.chef_tip && (
            <div className="mt-2.5 flex gap-2.5 rounded-xl border-l-4 border-gold bg-gold/25 px-3.5 py-2.5 text-sm font-medium text-forest/85">
              <Lightbulb size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Chef tip:</strong> {step.chef_tip}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ═══════════════ MATCH step ═══════════════ */

const PAIR_STYLES = [
  { card: 'border-sage bg-sage/15', line: 'text-sage' },
  { card: 'border-gold bg-gold/40', line: 'text-gold-press' },
  { card: 'border-ember bg-ember/10', line: 'text-ember' },
  { card: 'border-forest bg-forest/5', line: 'text-forest' },
]

function MatchStep({ step, onWrong, hearts }) {
  const pairs = useMemo(() => {
    try {
      return JSON.parse(step.options_json || '[]')
    } catch {
      return []
    }
  }, [step])

  const rights = useMemo(
    () => pairs.map((p) => p.right).sort((a, b) => a.localeCompare(b)),
    [pairs],
  )

  const [matched, setMatched] = useState([]) // [{left, right}]
  const [selectedLeft, setSelectedLeft] = useState(null)
  const [wrongRight, setWrongRight] = useState(null)
  const [finished, setFinished] = useState(false)
  const [lines, setLines] = useState([])

  const wrapRef = useRef(null)
  const leftRefs = useRef(new Map())
  const rightRefs = useRef(new Map())

  const colorIdx = (item) => {
    const i = pairs.findIndex((p) => p.left === item || p.right === item)
    return i >= 0 ? i % PAIR_STYLES.length : 0
  }

  // Draw connecting lines for matched pairs
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || matched.length === 0) {
      setLines([])
      return
    }
    const raf = requestAnimationFrame(() => {
      const wRect = wrap.getBoundingClientRect()
      const next = matched.map((m) => {
        const l = leftRefs.current.get(m.left)
        const r = rightRefs.current.get(m.right)
        if (!l || !r) return null
        const lr = l.getBoundingClientRect()
        const rr = r.getBoundingClientRect()
        return {
          key: m.left,
          x1: lr.right - wRect.left,
          y1: lr.top - wRect.top + lr.height / 2,
          x2: rr.left - wRect.left,
          y2: rr.top - wRect.top + rr.height / 2,
          colorIdx: colorIdx(m.left),
        }
      }).filter(Boolean)
      setLines(next)
    })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched])

  useEffect(() => {
    const onResize = () => setLines((prev) => (prev.length ? [] : prev))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleLeft = (left) => {
    if (finished) return
    setSelectedLeft((cur) => (cur === left ? null : left))
    setWrongRight(null)
  }

  const handleRight = (right) => {
    if (finished || !selectedLeft) return
    const pair = pairs.find((p) => p.left === selectedLeft)
    if (pair && pair.right === right) {
      const next = [...matched, { left: selectedLeft, right }]
      setMatched(next)
      setSelectedLeft(null)
      if (next.length === pairs.length) setFinished(true)
    } else {
      setWrongRight(right)
      onWrong()
      window.setTimeout(() => setWrongRight(null), 550)
    }
  }

  const isMatched = (item) => matched.some((m) => m.left === item || m.right === item)

  return (
    <div className="animate-fade-up">
      <span className="badge border-[1.5px] border-forest bg-cream-light text-xs text-forest/70">
        🔗 Match the pairs
      </span>
      <h2 className="mt-4 font-display text-[26px] font-bold leading-snug text-forest sm:text-[28px]">
        {step.prompt_text}
      </h2>
      <p className="mt-1.5 text-sm font-semibold text-sage-deep">
        Tap a term, then tap its match
      </p>

      <div ref={wrapRef} className="relative mt-6">
        {/* Connecting lines between paired cards */}
        <svg
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {lines.map((ln) => {
            const dx = Math.max((ln.x2 - ln.x1) * 0.5, 24)
            return (
              <g key={ln.key} className={PAIR_STYLES[ln.colorIdx].line}>
                <path
                  d={`M ${ln.x1} ${ln.y1} C ${ln.x1 + dx} ${ln.y1}, ${ln.x2 - dx} ${ln.y2}, ${ln.x2} ${ln.y2}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx={ln.x1} cy={ln.y1} r="4.5" fill="currentColor" />
                <circle cx={ln.x2} cy={ln.y2} r="4.5" fill="currentColor" />
              </g>
            )
          })}
        </svg>

        <div className="relative z-0 grid grid-cols-2 gap-x-8 gap-y-3 sm:gap-x-12">
          {/* Left column */}
          <div className="grid content-start gap-3">
            {pairs.map((p) => {
              const done = isMatched(p.left)
              const selected = selectedLeft === p.left
              const ci = colorIdx(p.left)
              return (
                <button
                  key={p.left}
                  ref={(el) => {
                    if (el) leftRefs.current.set(p.left, el)
                    else leftRefs.current.delete(p.left)
                  }}
                  onClick={() => handleLeft(p.left)}
                  disabled={done || finished}
                  className={`relative min-h-[52px] rounded-2xl border-[1.5px] px-3.5 py-3 text-left text-sm font-bold transition-all duration-150 ease-tactile ${
                    done
                      ? `${PAIR_STYLES[ci].card} text-forest/70 shadow-none`
                      : selected
                        ? 'border-forest bg-forest text-cream shadow-[0_4px_0_0_var(--forest-press)] -translate-y-0.5'
                        : 'border-forest/25 bg-cream-light text-forest shadow-press-soft hover:-translate-y-0.5 hover:border-forest active:translate-y-1 active:shadow-none'
                  }`}
                >
                  {done && (
                    <Check
                      size={15}
                      className="absolute right-2 top-2 text-sage-deep"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  )}
                  {p.left}
                </button>
              )
            })}
          </div>

          {/* Right column */}
          <div className="grid content-start gap-3">
            {rights.map((r) => {
              const done = isMatched(r)
              const ci = colorIdx(r)
              const isWrong = wrongRight === r
              return (
                <button
                  key={r}
                  ref={(el) => {
                    if (el) rightRefs.current.set(r, el)
                    else rightRefs.current.delete(r)
                  }}
                  onClick={() => handleRight(r)}
                  disabled={done || finished || !selectedLeft}
                  className={`relative min-h-[52px] rounded-2xl border-[1.5px] px-3.5 py-3 text-left text-sm font-bold transition-all duration-150 ease-tactile ${
                    done
                      ? `${PAIR_STYLES[ci].card} text-forest/70 shadow-none`
                      : isWrong
                        ? 'animate-shake border-ember bg-ember/10 text-forest'
                        : selectedLeft && !done
                          ? 'border-gold bg-gold/40 text-forest shadow-[0_4px_0_0_var(--gold-press)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none'
                          : 'border-forest/25 bg-cream-light text-forest shadow-press-soft'
                  }`}
                >
                  {done && (
                    <Check
                      size={15}
                      className="absolute right-2 top-2 text-sage-deep"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  )}
                  {r}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {finished && step.explanation && (
        <div className="mt-5 animate-pop-in rounded-2xl border-[1.5px] border-sage bg-sage/10 p-4">
          <div className="flex items-center gap-2 font-bold text-forest">
            <Check size={20} className="text-sage-deep" strokeWidth={3} /> All matched!
          </div>
          <div className="mt-2 flex gap-2.5 text-sm font-medium leading-relaxed text-forest/75">
            <ChefHat size={17} className="mt-0.5 shrink-0 text-sage" aria-hidden="true" />
            <span>{step.explanation}</span>
          </div>
          {step.chef_tip && (
            <div className="mt-2.5 flex gap-2.5 rounded-xl border-l-4 border-gold bg-gold/25 px-3.5 py-2.5 text-sm font-medium text-forest/85">
              <Lightbulb size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <strong>Chef tip:</strong> {step.chef_tip}
              </span>
            </div>
          )}
        </div>
      )}

      {hearts <= 0 && !finished && (
        <p className="mt-4 text-sm font-bold text-ember">
          Out of hearts — refill from the card below to keep cooking.
        </p>
      )}
    </div>
  )
}

/* ═══════════════ COOK INSTRUCTION step ═══════════════ */

function CookInstructionStep({ step, stepNumber }) {
  return (
    <div className="animate-fade-up">
      <div className="card p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <span
            className="flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-forest bg-gold font-display text-xl font-extrabold text-forest tabular-nums"
            style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
            aria-hidden="true"
          >
            {stepNumber}
          </span>
          <ChefHat size={44} className="text-sage" strokeWidth={1.6} aria-hidden="true" />
        </div>

        <p className="mt-5 text-[22px] font-medium leading-snug text-forest sm:text-[26px]">
          {step.prompt_text}
        </p>

        {step.explanation && (
          <p className="mt-4 text-[15px] font-medium leading-relaxed text-forest/55">
            {step.explanation}
          </p>
        )}

        {step.chef_tip && (
          <div className="mt-5 flex gap-3 rounded-r-xl border-l-4 border-gold bg-gold/25 px-4 py-3.5">
            <ChefHat size={18} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
            <p className="text-sm font-medium leading-relaxed text-forest/85">
              <strong className="font-extrabold">Chef tip:</strong> {step.chef_tip}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ═══════════════ COOK TIMER step ═══════════════ */

function CookTimerStep({ step, onContinue }) {
  const total = step.timer_seconds || 60
  const [remaining, setRemaining] = useState(total)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(intervalRef.current)
            setRunning(false)
            setDone(true)
            playBeep()
            return 0
          }
          return r - 1
        })
      }, 1000)
    }
    return () => clearInterval(intervalRef.current)
  }, [running, remaining])

  const start = () => !done && setRunning(true)
  const pause = () => setRunning(false)
  const reset = () => {
    clearInterval(intervalRef.current)
    setRunning(false)
    setDone(false)
    setRemaining(total)
  }

  const R = 100
  const C = 2 * Math.PI * R
  const progress = (total - remaining) / total
  const danger = remaining <= 10 && !done

  return (
    <div className="animate-fade-up">
      <div className="card p-5 text-center sm:p-7">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border-[1.5px] border-forest bg-gold px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-forest">
          <Timer size={14} aria-hidden="true" /> Timed step
        </div>

        <p className="mx-auto max-w-lg text-lg font-medium leading-snug text-forest sm:text-xl">
          {step.prompt_text}
        </p>

        {/* Circular progress ring */}
        <div className="relative mx-auto mt-6 h-56 w-56 sm:h-64 sm:w-64">
          <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
            <circle
              cx="120"
              cy="120"
              r={R}
              fill="none"
              stroke="var(--forest)"
              strokeOpacity="0.12"
              strokeWidth="15"
            />
            <circle
              cx="120"
              cy="120"
              r={R}
              fill="none"
              stroke={done ? 'var(--sage)' : danger ? 'var(--ember)' : 'var(--forest)'}
              strokeWidth="15"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              transform="rotate(-90 120 120)"
              style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {done ? (
              <>
                <Check size={44} className="text-sage" strokeWidth={3} aria-hidden="true" />
                <span
                  className="mt-1 font-display text-2xl font-extrabold text-sage animate-pulse"
                  role="status"
                  aria-live="polite"
                >
                  Done!
                </span>
              </>
            ) : (
              <>
                <span
                  className={`font-display text-5xl font-extrabold tabular-nums sm:text-6xl ${
                    danger ? 'text-ember' : 'text-forest'
                  }`}
                  aria-hidden="true"
                >
                  {formatTime(remaining)}
                </span>
                <span className="sr-only" role="timer" aria-live="polite">
                  {formatTime(remaining)} remaining
                </span>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!done && (
            <>
              <button onClick={running ? pause : start} className={running ? 'btn-secondary' : 'btn-primary'}>
                {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button onClick={reset} className="btn-secondary">
                <RotateCcw size={18} aria-hidden="true" /> Reset
              </button>
            </>
          )}
        </div>

        {done && (
          <p className="mt-4 font-bold text-sage-deep" role="status" aria-live="polite">
            ⏰ Time's up — nice work, chef!
          </p>
        )}

        {step.explanation && (
          <p className="mx-auto mt-5 max-w-lg text-sm font-medium leading-relaxed text-forest/55">
            {step.explanation}
          </p>
        )}
        {step.chef_tip && (
          <div className="mx-auto mt-4 flex max-w-lg gap-3 rounded-r-xl border-l-4 border-gold bg-gold/25 px-4 py-3 text-left">
            <ChefHat size={18} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
            <p className="text-sm font-medium leading-relaxed text-forest/85">
              <strong className="font-extrabold">Chef tip:</strong> {step.chef_tip}
            </p>
          </div>
        )}

        {/* Quiet skip link */}
        <button
          onClick={onContinue}
          className="mt-5 min-h-[44px] text-sm font-semibold text-forest/50 underline-offset-4 transition hover:text-forest hover:underline"
        >
          Skip timer &amp; continue
        </button>
      </div>
    </div>
  )
}

/* ═══════════════ LessonPlayer ═══════════════ */

export default function LessonPlayer({ lesson, duel, progress, onExit, onProgressChange, onComplete }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [gainedXp, setGainedXp] = useState(0)
  const [refilling, setRefilling] = useState(false)
  const [celebrateBurst, setCelebrateBurst] = useState(0)
  // Cook-Off race state
  const [duelElapsed, setDuelElapsed] = useState(0)
  const [duelResult, setDuelResult] = useState(null) // {won, finalSeconds, opponentTotal, xp}
  const duelStartRef = useRef(null)

  const hearts = progress?.hearts ?? 5
  const outOfHearts = hearts <= 0

  const steps = lesson.steps || []
  const current = steps[stepIndex]
  const progressPct = completed ? 100 : (stepIndex / Math.max(steps.length, 1)) * 100
  const isLast = stepIndex + 1 >= steps.length

  const xpDisplay = useCountUp(gainedXp)

  /* ── Cook-Off: opponent schedule math + real-time race clock ── */
  const opponentSchedule = duel?.opponent_step_seconds || []
  const opponentTotal = opponentSchedule.reduce((a, b) => a + b, 0)
  const opponentPct =
    opponentTotal > 0 ? Math.min(100, (duelElapsed / opponentTotal) * 100) : 0
  const opponentCum = []
  let acc = 0
  for (const s of opponentSchedule) {
    acc += s
    opponentCum.push(acc)
  }
  const opponentDoneSteps = opponentCum.filter((t) => duelElapsed >= t).length
  const opponentFinished = duelElapsed >= opponentTotal

  useEffect(() => {
    if (!duel || completed) return
    if (duelStartRef.current === null) duelStartRef.current = Date.now()
    const id = setInterval(() => {
      setDuelElapsed((Date.now() - duelStartRef.current) / 1000)
    }, 250)
    return () => clearInterval(id)
  }, [duel, completed])

  const advance = useCallback(() => {
    setAnswered(false)
    setStepIndex((i) => (i + 1 >= steps.length ? i : i + 1))
  }, [steps.length])

  const handleAnswer = useCallback(
    async (correct) => {
      setAnswered(true)
      if (!correct) {
        try {
          const updated = await api.loseHeart()
          onProgressChange(updated)
        } catch (err) {
          console.error(err)
        }
      }
    },
    [onProgressChange],
  )

  const handleWrong = useCallback(async () => {
    try {
      const updated = await api.loseHeart()
      onProgressChange(updated)
    } catch (err) {
      console.error(err)
    }
  }, [onProgressChange])

  const handleInlineRefill = async () => {
    setRefilling(true)
    try {
      const updated = await api.refillHearts()
      onProgressChange(updated)
    } catch (err) {
      console.error(err)
    } finally {
      setRefilling(false)
    }
  }

  const handleContinue = useCallback(async () => {
    if (isLast) {
      try {
        const updated = await api.completeLesson(lesson.id)
        if (duel) {
          // Race over: compare your finish time with the opponent's schedule
          const finalSeconds =
            (Date.now() - (duelStartRef.current || Date.now())) / 1000
          const won = finalSeconds <= opponentTotal
          const res = await api.completeDuel(duel.id, {
            elapsed_seconds: finalSeconds,
            won,
          })
          setDuelResult({
            won: res.duel.status === 'won',
            finalSeconds,
            opponentTotal,
            xp: res.xp_awarded,
          })
          setGainedXp(lesson.xp_reward + res.xp_awarded)
          onProgressChange(res.progress)
        } else {
          setGainedXp(lesson.xp_reward)
          onProgressChange(updated)
        }
        setCompleted(true)
        setCelebrateBurst((b) => b + 1)
        onComplete()
      } catch (err) {
        console.error(err)
      }
    } else {
      advance()
    }
  }, [isLast, lesson, duel, opponentTotal, onProgressChange, advance, onComplete])

  // MCQ auto-advance after feedback window
  useEffect(() => {
    if (current && current.step_type === 'mcq' && answered) {
      const t = setTimeout(() => {
        if (stepIndex + 1 >= steps.length) handleContinue()
        else advance()
      }, 2600)
      return () => clearTimeout(t)
    }
  }, [answered, current, stepIndex, steps.length, advance, handleContinue])

  if (!current && !completed) return null

  /* ── Completion celebration (or Cook-Off race result) ── */
  if (completed) {
    const isVictory = Boolean(duelResult?.won)
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-cream px-6 text-center">
        <ConfettiBurst trigger={celebrateBurst} count={80} big />
        <div className="relative z-10 flex flex-col items-center animate-fade-up">
          <span
            className={`flex h-24 w-24 items-center justify-center rounded-full border-[1.5px] border-forest text-5xl ${
              duelResult && !isVictory ? 'bg-cream-light' : 'bg-gold'
            }`}
            style={{ boxShadow: '0 6px 0 0 var(--forest)' }}
            aria-hidden="true"
          >
            {duelResult ? (
              <span className="text-5xl">{isVictory ? '🏆' : '💪'}</span>
            ) : (
              <PartyPopper size={44} className="text-forest" />
            )}
          </span>

          <h1 className="mt-7 font-display text-4xl font-black leading-tight text-forest sm:text-5xl">
            {duelResult
              ? isVictory
                ? 'Victory!'
                : 'So close!'
              : 'Lesson complete!'}
          </h1>
          <p className="mt-2 font-display text-lg font-semibold italic text-sage-deep">
            {duelResult
              ? isVictory
                ? `You outcooked ${duel.opponent_name}!`
                : `${duel.opponent_name} was faster this time.`
              : lesson.title}
          </p>

          {/* Race summary */}
          {duelResult && duel && (
            <div
              className="mt-5 flex items-center gap-4 rounded-2xl border-[1.5px] border-forest bg-cream-light px-5 py-3 text-sm font-extrabold text-forest"
              style={{ boxShadow: '0 4px 0 0 var(--forest)' }}
            >
              <span className="tabular-nums">
                You {formatTime(Math.floor(duelResult.finalSeconds))}
              </span>
              <span className={isVictory ? 'text-sage-deep' : 'text-ember'}>
                VS
              </span>
              <span className="tabular-nums">
                {duel.opponent_emoji} {duel.opponent_name.replace('Chef ', '')}{' '}
                {formatTime(Math.floor(duelResult.opponentTotal))}
              </span>
            </div>
          )}

          <div
            className="card mt-6 flex items-center gap-3 px-8 py-5 animate-xp-pop"
            style={{ boxShadow: '0 6px 0 0 var(--forest)' }}
          >
            <span className="text-4xl" aria-hidden="true">⭐</span>
            <span className="font-display text-4xl font-black text-forest tabular-nums">
              +{xpDisplay} XP
            </span>
          </div>
          <p className="mt-2 text-xs font-bold text-forest/55 tabular-nums">
            {duelResult
              ? `${lesson.xp_reward} lesson · +${duelResult.xp} duel ${
                  isVictory ? 'win' : 'consolation'
                }`
              : 'Lesson reward'}
          </p>

          <button onClick={onExit} className="btn-primary mt-8 min-w-[240px]">
            Back to path <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    )
  }

  const canContinue =
    current.step_type === 'mcq'
      ? answered
      : current.step_type === 'match'
        ? answered
        : true

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-cream">
      {/* ── Header: exit + thick sage progress + counter ── */}
      <div className="border-b-[1.5px] border-forest/15 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <button
            onClick={onExit}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-forest bg-cream-light text-forest transition-all duration-150 hover:bg-cream active:translate-y-0.5"
            style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
            aria-label="Exit lesson"
          >
            <X size={20} />
          </button>
          {duel ? (
            /* ── Cook-Off: twin race bars + clock ── */
            <div className="flex flex-1 flex-col gap-1.5" aria-label="Race progress">
              <div className="flex items-center gap-2">
                <span className="w-14 shrink-0 truncate text-[11px] font-extrabold text-forest">
                  You
                </span>
                <div
                  className="h-2.5 flex-1 overflow-hidden rounded-full border border-forest/20 bg-cream-light"
                  role="progressbar"
                  aria-valuenow={Math.round(progressPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Your progress"
                >
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-500 ease-tactile"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="shrink-0 text-[10px] font-extrabold text-forest/70 tabular-nums">
                  {Math.min(stepIndex + 1, steps.length)}/{steps.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="w-14 shrink-0 truncate text-[11px] font-extrabold text-forest"
                  title={duel.opponent_name}
                >
                  {duel.opponent_emoji} {duel.opponent_name.replace('Chef ', '')}
                </span>
                <div
                  className="h-2.5 flex-1 overflow-hidden rounded-full border border-forest/20 bg-cream-light"
                  role="progressbar"
                  aria-valuenow={Math.round(opponentPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${duel.opponent_name} progress`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-linear ${
                      opponentFinished ? 'bg-ember' : 'bg-forest'
                    }`}
                    style={{ width: `${opponentPct}%` }}
                  />
                </div>
                <span className="shrink-0 text-[10px] font-extrabold text-forest/70 tabular-nums">
                  {Math.min(opponentDoneSteps + 1, steps.length)}/{steps.length}
                </span>
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold text-forest/60">
                <span className="tabular-nums" aria-live="off">
                  ⏱ {formatTime(Math.floor(duelElapsed))}
                </span>
                {opponentFinished ? (
                  <span className="text-ember" role="status">
                    {duel.opponent_name} finished!
                  </span>
                ) : (
                  <span className="tabular-nums">
                    est {formatTime(Math.floor(opponentTotal))}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <>
              <div
                className="h-4 flex-1 overflow-hidden rounded-full border-[1.5px] border-forest/20 bg-cream-light"
                role="progressbar"
                aria-valuenow={Math.round(progressPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Lesson progress"
              >
                <div
                  className="h-full rounded-full bg-sage transition-all duration-500 ease-tactile"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="shrink-0 text-sm font-extrabold text-forest/70 tabular-nums">
                {stepIndex + 1} / {steps.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:py-8">
        <div className="relative mx-auto max-w-[640px]">
          {/* Decorative doodles */}
          <svg
            viewBox="0 0 80 80"
            className="pointer-events-none absolute -left-20 -top-6 hidden h-16 w-16 -rotate-12 opacity-40 xl:block"
            aria-hidden="true"
            fill="none"
            stroke="var(--sage)"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M40 72 C40 50 38 30 34 12" />
            <path d="M37 52 C28 48 22 40 22 30 C32 32 37 40 37 48" />
            <path d="M39 38 C48 34 54 26 54 16 C44 18 39 26 39 34" />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="pointer-events-none absolute -right-20 top-0 hidden h-16 w-16 rotate-12 opacity-40 xl:block"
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

          {/* Out-of-hearts inline card */}
          {outOfHearts && (
            <div
              className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border-[1.5px] border-ember bg-cream-light px-4 py-3.5 animate-pop-in"
              role="status"
            >
              <Heart size={22} className="shrink-0 fill-ember text-ember" aria-hidden="true" />
              <div className="min-w-[180px] flex-1">
                <p className="text-sm font-extrabold text-forest">
                  You're out of hearts.
                </p>
                <p className="text-xs font-medium text-forest/60">
                  Refill to keep cooking.
                </p>
              </div>
              <button
                onClick={handleInlineRefill}
                disabled={refilling}
                className="btn-primary min-h-[44px] px-4 py-2 text-sm"
              >
                <RefreshCw size={15} aria-hidden="true" />
                {refilling ? 'Refilling…' : 'Refill'}
              </button>
            </div>
          )}

          {/* Step content */}
          <div key={stepIndex}>
            {current.step_type === 'mcq' ? (
              <McqStep step={current} onAnswer={handleAnswer} hearts={hearts} />
            ) : current.step_type === 'match' ? (
              <MatchStep step={current} onWrong={handleWrong} hearts={hearts} />
            ) : current.step_type === 'cook_timer' ? (
              <CookTimerStep step={current} onContinue={handleContinue} />
            ) : (
              <CookInstructionStep step={current} stepNumber={stepIndex + 1} />
            )}
          </div>
        </div>
      </div>

      {/* ── Sticky footer with Continue ── */}
      <div className="border-t-[1.5px] border-forest/15 bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[640px] justify-end">
          <button
            onClick={handleContinue}
            disabled={!canContinue}
            className="btn-primary w-full sm:w-auto sm:min-w-[220px]"
          >
            {isLast ? 'Complete lesson' : 'Continue'}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
