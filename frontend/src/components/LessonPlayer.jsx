import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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

/* ---------- audio beep via WebAudio ---------- */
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

/* ---------- MCQ step ---------- */
function McqStep({ step, onAnswer, hearts }) {
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const options = useMemo(() => {
    try {
      return JSON.parse(step.options_json || '[]')
    } catch {
      return []
    }
  }, [step])

  const isCorrect = selected !== null && selected === step.correct_answer
  const wrong = revealed && !isCorrect

  const handlePick = (opt) => {
    if (revealed) return
    setSelected(opt)
    setRevealed(true)
    onAnswer(opt === step.correct_answer)
  }

  return (
    <div className="animate-pop-in">
      <h2 className="text-xl font-extrabold leading-snug text-forest sm:text-2xl">
        {step.prompt_text}
      </h2>

      <div className="mt-6 grid gap-3">
        {options.map((opt) => {
          const picked = selected === opt
          const showRight = revealed && opt === step.correct_answer
          const showWrong = revealed && picked && opt !== step.correct_answer
          return (
            <button
              key={opt}
              onClick={() => handlePick(opt)}
              disabled={revealed}
              className={`flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-4 text-left font-semibold transition-all duration-150 ${
                showRight
                  ? 'border-sage bg-sage/20 text-forest shadow-[0_4px_0_#5C7458]'
                  : showWrong
                    ? 'border-red-400 bg-red-50 text-red-800 shadow-[0_4px_0_#E5B4B4]'
                    : revealed
                      ? 'border-forest/10 bg-white/70 text-forest/50'
                      : 'border-forest/25 bg-white text-forest hover:-translate-y-0.5 hover:border-forest hover:shadow-[0_4px_0_rgba(21,55,13,0.25)] active:translate-y-0.5 active:shadow-none'
              }`}
            >
              <span>{opt}</span>
              {showRight && <Check size={22} className="shrink-0 text-sage" strokeWidth={3} />}
              {showWrong && <XCircle size={22} className="shrink-0 text-red-500" strokeWidth={2.5} />}
            </button>
          )
        })}
      </div>

      {revealed && (
        <div
          className={`mt-6 animate-pop-in rounded-xl border-2 p-4 ${
            isCorrect ? 'border-sage bg-sage/15' : 'border-red-300 bg-red-50'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {isCorrect ? (
              <>
                <Check size={20} className="text-sage" strokeWidth={3} />
                <span className="text-forest">Correct!</span>
              </>
            ) : (
              <>
                <Heart size={18} className="fill-red-500 text-red-500" />
                <span className="text-red-700">
                  Not quite — {hearts} heart{hearts === 1 ? '' : 's'} left
                </span>
              </>
            )}
          </div>
          <div className="mt-2 flex gap-2 text-sm font-medium leading-relaxed text-forest/80">
            <Lightbulb size={16} className="mt-0.5 shrink-0 text-gold" />
            <span>{step.explanation}</span>
          </div>
          {step.chef_tip && (
            <div className="mt-2 flex gap-2 rounded-lg bg-gold/40 px-3 py-2 text-sm font-medium text-forest/85">
              <ChefHat size={16} className="mt-0.5 shrink-0" />
              <span>{step.chef_tip}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- MATCH step ---------- */
function MatchStep({ step, onAnswer, onWrong, hearts }) {
  const pairs = useMemo(() => {
    try {
      return JSON.parse(step.options_json || '[]')
    } catch {
      return []
    }
  }, [step])

  const [matched, setMatched] = useState([]) // [{left,right}]
  const [selectedLeft, setSelectedLeft] = useState(null)
  const [wrongRight, setWrongRight] = useState(null)
  const [finished, setFinished] = useState(false)

  const rightItems = useMemo(() => {
    const arr = pairs.map((p) => p.right)
    // deterministic shuffle based on finished order
    return [...arr].sort((a, b) => a.localeCompare(b))
  }, [pairs])

  const unmatchedRights = rightItems.filter(
    (r) => !matched.some((m) => m.right === r),
  )

  const handleLeft = (left) => {
    if (finished) return
    setSelectedLeft(left)
    setWrongRight(null)
  }

  const handleRight = (right) => {
    if (finished || !selectedLeft) return
    const pair = pairs.find((p) => p.left === selectedLeft)
    if (pair && pair.right === right) {
      const next = [...matched, { left: selectedLeft, right }]
      setMatched(next)
      setSelectedLeft(null)
      if (next.length === pairs.length) {
        setFinished(true)
        onAnswer(true)
      }
    } else {
      setWrongRight(right)
      onWrong()
      setTimeout(() => setWrongRight(null), 700)
    }
  }

  return (
    <div className="animate-pop-in">
      <h2 className="text-xl font-extrabold leading-snug text-forest sm:text-2xl">
        {step.prompt_text}
      </h2>
      <p className="mt-1 text-sm font-semibold text-sage">
        Tap a term, then tap its match
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
        <div className="grid content-start gap-3">
          {pairs.map((p) => {
            const done = matched.some((m) => m.left === p.left)
            const selected = selectedLeft === p.left
            return (
              <button
                key={p.left}
                onClick={() => handleLeft(p.left)}
                disabled={done || finished}
                className={`rounded-xl border-2 px-3 py-3 text-sm font-bold transition-all duration-150 ${
                  done
                    ? 'border-sage bg-sage/25 text-forest/70'
                    : selected
                      ? 'border-forest bg-forest text-cream shadow-[0_4px_0_#0B2107]'
                      : 'border-forest/25 bg-white text-forest hover:-translate-y-0.5 hover:border-forest active:translate-y-0.5'
                }`}
              >
                {done ? '✅ ' : ''}
                {p.left}
              </button>
            )
          })}
        </div>
        <div className="grid content-start gap-3">
          {unmatchedRights.map((r) => (
            <button
              key={r}
              onClick={() => handleRight(r)}
              disabled={!selectedLeft || finished}
              className={`rounded-xl border-2 px-3 py-3 text-sm font-bold transition-all duration-150 ${
                wrongRight === r
                  ? 'border-red-400 bg-red-50 text-red-700 animate-shake'
                  : selectedLeft
                    ? 'border-gold bg-gold/40 text-forest hover:-translate-y-0.5 hover:border-forest active:translate-y-0.5'
                    : 'border-forest/15 bg-white/60 text-forest/40'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {matched.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {matched.map((m) => (
            <span key={m.left} className="badge border-2 border-sage bg-sage/20 text-forest text-xs">
              {m.left} ↔ {m.right}
            </span>
          ))}
        </div>
      )}

      {finished && (
        <div className="mt-6 animate-pop-in rounded-xl border-2 border-sage bg-sage/15 p-4">
          <div className="flex items-center gap-2 font-bold text-forest">
            <Check size={20} className="text-sage" strokeWidth={3} /> All matched!
          </div>
          {step.explanation && (
            <p className="mt-2 text-sm font-medium text-forest/80">{step.explanation}</p>
          )}
          {step.chef_tip && (
            <div className="mt-2 flex gap-2 rounded-lg bg-gold/40 px-3 py-2 text-sm font-medium text-forest/85">
              <ChefHat size={16} className="mt-0.5 shrink-0" />
              <span>{step.chef_tip}</span>
            </div>
          )}
        </div>
      )}

      {hearts <= 0 && (
        <p className="mt-4 text-sm font-bold text-red-600">
          Out of hearts! Refill from the header to keep going.
        </p>
      )}
    </div>
  )
}

/* ---------- COOK INSTRUCTION step ---------- */
function CookInstructionStep({ step, onContinue }) {
  return (
    <div className="animate-pop-in">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-gold bg-gold/40 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-forest">
        <ChefHat size={14} /> Kitchen Step
      </div>
      <div className="card border-2 border-sage/40 bg-white p-5 sm:p-6">
        <p className="font-display text-lg font-semibold leading-relaxed text-forest sm:text-xl">
          {step.prompt_text}
        </p>
      </div>
      {step.explanation && (
        <div className="mt-4 flex gap-2 rounded-xl bg-cream/80 border border-gold/60 px-4 py-3 text-sm font-medium text-forest/85">
          <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#B8912F]" />
          <span>{step.explanation}</span>
        </div>
      )}
      {step.chef_tip && (
        <div className="mt-3 flex gap-2 rounded-xl bg-gold/35 px-4 py-3 text-sm font-medium text-forest/90">
          <ChefHat size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong>Chef tip:</strong> {step.chef_tip}
          </span>
        </div>
      )}
      <button onClick={onContinue} className="btn-primary mt-6 w-full">
        Done — Next step <ArrowRight size={18} />
      </button>
    </div>
  )
}

/* ---------- COOK TIMER step ---------- */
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

  const start = () => {
    if (done) return
    setRunning(true)
  }
  const pause = () => setRunning(false)
  const reset = () => {
    clearInterval(intervalRef.current)
    setRunning(false)
    setDone(false)
    setRemaining(total)
  }

  const progressPct = ((total - remaining) / total) * 100
  const danger = remaining <= 10 && !done

  return (
    <div className="animate-pop-in">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-gold bg-gold/40 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-forest">
        <Timer size={14} /> Timed Step
      </div>

      <div className="card border-2 border-forest/20 bg-white p-5 text-center sm:p-6">
        <p className="font-display text-lg font-semibold leading-relaxed text-forest sm:text-xl">
          {step.prompt_text}
        </p>

        <div
          className={`mx-auto mt-6 flex h-36 w-36 items-center justify-center rounded-full border-8 transition-colors duration-300 ${
            done
              ? 'border-sage bg-sage/20'
              : danger
                ? 'border-red-400 bg-red-50'
                : 'border-forest/30 bg-cream/60'
          }`}
        >
          <span
            className={`font-display text-4xl font-extrabold tabular-nums ${
              done ? 'text-sage' : danger ? 'text-red-600' : 'text-forest'
            }`}
          >
            {done ? '✓' : formatTime(remaining)}
          </span>
        </div>

        {/* progress ring bar */}
        <div className="mx-auto mt-5 h-3 w-full max-w-sm overflow-hidden rounded-full border border-forest/15 bg-white">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${
              done ? 'bg-sage' : danger ? 'bg-red-400' : 'bg-gold'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-5 flex justify-center gap-3">
          {!done && (
            <>
              <button
                onClick={running ? pause : start}
                className={running ? 'btn-secondary' : 'btn-primary'}
              >
                {running ? <Pause size={18} /> : <Play size={18} />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button onClick={reset} className="btn-secondary">
                <RotateCcw size={18} /> Reset
              </button>
            </>
          )}
        </div>

        {done && (
          <p className="mt-4 font-bold text-sage">⏰ Time's up — nice work, chef!</p>
        )}
      </div>

      {step.explanation && (
        <div className="mt-4 flex gap-2 rounded-xl bg-cream/80 border border-gold/60 px-4 py-3 text-sm font-medium text-forest/85">
          <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#B8912F]" />
          <span>{step.explanation}</span>
        </div>
      )}
      {step.chef_tip && (
        <div className="mt-3 flex gap-2 rounded-xl bg-gold/35 px-4 py-3 text-sm font-medium text-forest/90">
          <ChefHat size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong>Chef tip:</strong> {step.chef_tip}
          </span>
        </div>
      )}

      <button onClick={onContinue} className="btn-primary mt-6 w-full">
        {done ? 'Next step' : 'Skip timer & continue'} <ArrowRight size={18} />
      </button>
    </div>
  )
}

/* ---------- LessonPlayer ---------- */
export default function LessonPlayer({ lesson, progress, onExit, onProgressChange, onComplete }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [gainedXp, setGainedXp] = useState(0)
  const [refilling, setRefilling] = useState(false)

  const hearts = progress?.hearts ?? 5
  const outOfHearts = hearts <= 0

  const steps = lesson.steps || []
  const current = steps[stepIndex]
  const progressPct = completed
    ? 100
    : (stepIndex / Math.max(steps.length, 1)) * 100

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

  const advance = useCallback(() => {
    setAnswered(false)
    setStepIndex((i) => {
      if (i + 1 >= steps.length) return i
      return i + 1
    })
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

  const handleContinue = useCallback(async () => {
    if (stepIndex + 1 >= steps.length) {
      // finish lesson
      try {
        const updated = await api.completeLesson(lesson.id)
        setGainedXp(lesson.xp_reward)
        onProgressChange(updated)
        setCompleted(true)
        onComplete()
      } catch (err) {
        console.error(err)
      }
    } else {
      advance()
    }
  }, [stepIndex, steps.length, lesson, onProgressChange, advance, onComplete])

  // auto-advance after correct MCQ answer feedback window
  useEffect(() => {
    if (current && current.step_type === 'mcq' && answered) {
      const t = setTimeout(() => {
        if (stepIndex + 1 >= steps.length) {
          handleContinue()
        } else {
          advance()
        }
      }, 2200)
      return () => clearTimeout(t)
    }
  }, [answered, current, stepIndex, steps.length, advance, handleContinue])

  if (!current && !completed) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-cream">
      {/* top bar with progress + exit */}
      <div className="border-b-2 border-forest/15 bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            onClick={onExit}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-forest/20 bg-white text-forest transition hover:border-forest"
            aria-label="Exit lesson"
          >
            <X size={18} />
          </button>
          <div className="h-4 flex-1 overflow-hidden rounded-full border border-forest/15 bg-white">
            <div
              className="h-full rounded-full bg-sage transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-bold text-forest/70">
            {Math.min(stepIndex + 1, steps.length)}/{steps.length}
          </span>
        </div>
      </div>

      {/* body */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl">
          {outOfHearts && !completed && (
            <div className="mb-5 animate-pop-in rounded-xl border-2 border-red-300 bg-red-50 p-4 text-center">
              <p className="font-bold text-red-700">
                ❤️ You're out of hearts! Refill to keep learning.
              </p>
              <button
                onClick={handleInlineRefill}
                disabled={refilling}
                className="btn-gold mt-3 text-sm"
              >
                <RefreshCw size={16} />
                {refilling ? 'Refilling…' : 'Refill Hearts (5/5)'}
              </button>
            </div>
          )}

          {completed ? (
            <div className="animate-pop-in text-center">
              <div className="mx-auto flex h-24 w-24 animate-float items-center justify-center rounded-full bg-gold text-forest shadow-[0_8px_24px_rgba(21,55,13,0.2)]">
                <PartyPopper size={44} />
              </div>
              <h2 className="mt-6 text-3xl font-extrabold text-forest sm:text-4xl">
                Lesson complete!
              </h2>
              <p className="mt-2 font-display text-lg font-semibold text-sage">
                {lesson.title}
              </p>
              <div className="mx-auto mt-6 flex max-w-xs flex-col gap-3">
                <div className="card flex items-center justify-center gap-2 border-gold bg-gold/40 py-4">
                  <span className="text-2xl">⭐</span>
                  <span className="font-display text-2xl font-extrabold text-forest">
                    +{gainedXp} XP
                  </span>
                </div>
              </div>
              <button onClick={onExit} className="btn-primary mt-8 w-full max-w-xs">
                Continue <ArrowRight size={18} />
              </button>
            </div>
          ) : current.step_type === 'mcq' ? (
            <>
              <McqStep step={current} onAnswer={handleAnswer} hearts={hearts} />
              {answered && current.step_type === 'mcq' && (
                <button onClick={handleContinue} className="btn-primary mt-6 w-full">
                  {stepIndex + 1 >= steps.length ? 'Finish lesson' : 'Continue'}{' '}
                  <ArrowRight size={18} />
                </button>
              )}
            </>
          ) : current.step_type === 'match' ? (
            <>
              <MatchStep
                step={current}
                onAnswer={handleAnswer}
                onWrong={handleWrong}
                hearts={hearts}
              />
              {answered && (
                <button onClick={handleContinue} className="btn-primary mt-6 w-full">
                  {stepIndex + 1 >= steps.length ? 'Finish lesson' : 'Continue'}{' '}
                  <ArrowRight size={18} />
                </button>
              )}
            </>
          ) : current.step_type === 'cook_timer' ? (
            <CookTimerStep step={current} onContinue={handleContinue} />
          ) : (
            <CookInstructionStep step={current} onContinue={handleContinue} />
          )}
        </div>
      </div>
    </div>
  )
}
