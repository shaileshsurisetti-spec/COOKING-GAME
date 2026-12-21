import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Swords, X } from 'lucide-react'
import api from './api.js'
import TopBar from './components/TopBar.jsx'
import CountrySelector from './components/CountrySelector.jsx'
import SkillTree from './components/SkillTree.jsx'
import LessonPlayer from './components/LessonPlayer.jsx'

/* ── Friendly error card: "Your kitchen is closed for a moment" ── */
function ErrorCard({ error, onRetry }) {
  return (
    <div className="mx-auto mt-10 max-w-md animate-fade-up px-4">
      <div className="card p-8 text-center">
        <svg viewBox="0 0 96 96" className="mx-auto h-24 w-24" aria-hidden="true">
          <circle cx="48" cy="48" r="44" className="fill-cream" stroke="var(--forest)" strokeWidth="2.5" />
          <path
            d="M30 52 h36 v14 a10 10 0 0 1 -10 10 H40 a10 10 0 0 1 -10 -10 z"
            className="fill-cream-light"
            stroke="var(--forest)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M66 56 h6 a6 6 0 0 1 0 12 h-6" fill="none" stroke="var(--forest)" strokeWidth="3" strokeLinecap="round" />
          <path d="M34 52 q14 -8 28 0" fill="none" stroke="var(--ember)" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M40 34 q3 -5 0 -9 M48 36 q3 -6 0 -11 M56 34 q3 -5 0 -9"
            fill="none"
            stroke="var(--sage)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
        <h2 className="mt-4 text-2xl font-extrabold text-forest">
          Your kitchen is closed for a moment
        </h2>
        <p className="mt-2 text-sm font-medium leading-relaxed text-forest/60">
          We couldn't reach the recipe book. Give it another try — the stove
          should be warm in a second.
        </p>
        <p className="mt-3 break-words rounded-xl bg-cream px-3 py-2 font-mono text-xs text-forest/50">
          {error}
        </p>
        <button onClick={onRetry} className="btn-primary mt-5 w-full">
          <RefreshCw size={18} />
          Try again
        </button>
      </div>
    </div>
  )
}

/* ── Skeleton loaders shaped like the home screen ── */
function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-10" aria-busy="true" aria-label="Loading">
      <div className="text-center">
        <div className="skeleton mx-auto h-8 w-56 rounded-full" />
        <div className="skeleton mx-auto mt-5 h-14 w-full max-w-xl rounded-2xl" />
        <div className="skeleton mx-auto mt-3 h-6 w-full max-w-lg rounded-xl" />
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="skeleton h-72 w-full" />
        <div className="skeleton h-72 w-full" />
      </div>
    </div>
  )
}

/* ── Cook-Off matchmaking overlay (searching → opponent found) ── */
function DuelOverlay({ phase, pendingDuel, playerLevel, onBegin, onCancel }) {
  if (!phase) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cook-Off matchmaking"
    >
      <div className="card w-full max-w-sm animate-pop-in p-6 text-center">
        {phase === 'searching' ? (
          <>
            <div
              className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-sage border-t-transparent"
              aria-hidden="true"
            />
            <h2 className="mt-5 font-display text-2xl font-extrabold text-forest">
              Finding a chef…
            </h2>
            <p className="mt-2 text-sm font-medium text-forest/60">
              Matching you with an opponent at your level
            </p>
          </>
        ) : (
          pendingDuel && (
            <>
              <span
                className="badge border-[1.5px] border-forest bg-gold text-forest"
                style={{ boxShadow: '0 3px 0 0 var(--forest)' }}
              >
                <Swords size={15} aria-hidden="true" /> Cook-Off
              </span>
              <div className="mt-5 flex items-center justify-center gap-4">
                <div className="text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-forest bg-cream text-3xl">
                    👨‍🍳
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-forest">You</p>
                  <p className="text-xs font-bold text-sage-deep tabular-nums">
                    Level {playerLevel}
                  </p>
                </div>
                <span className="font-display text-2xl font-black text-ember">VS</span>
                <div className="text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-forest bg-cream text-3xl">
                    {pendingDuel.duel.opponent_emoji}
                  </div>
                  <p className="mt-2 max-w-[110px] truncate text-sm font-extrabold text-forest">
                    {pendingDuel.duel.opponent_name}
                  </p>
                  <p className="text-xs font-bold text-sage-deep tabular-nums">
                    Level {pendingDuel.duel.opponent_level}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm font-medium text-forest/65">
                First to finish the recipe wins. Ready to cook?
              </p>
              <button onClick={onBegin} className="btn-primary mt-5 w-full">
                <Swords size={18} aria-hidden="true" /> Begin race
              </button>
              <button
                onClick={onCancel}
                className="mt-3 min-h-[44px] w-full text-sm font-semibold text-forest/55 underline-offset-4 transition hover:text-forest hover:underline"
              >
                Cancel
              </button>
            </>
          )
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(null)
  const [countries, setCountries] = useState([])
  const [selectedCountryId, setSelectedCountryId] = useState(null)
  const [curriculum, setCurriculum] = useState(null)
  const [activeLesson, setActiveLesson] = useState(null)
  // Cook-Off duel state
  const [duelPhase, setDuelPhase] = useState(null) // null | 'searching' | 'found'
  const [pendingDuel, setPendingDuel] = useState(null) // {duel, lesson}
  const [activeDuel, setActiveDuel] = useState(null) // duel object during race

  const refreshProgress = useCallback(async () => {
    try {
      const data = await api.getProgress()
      setProgress(data)
      return data
    } catch (err) {
      setError(err.message)
      return null
    }
  }, [])

  const loadCountries = useCallback(async () => {
    try {
      const data = await api.getCountries()
      setCountries(data)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const loadCurriculum = useCallback(async (countryId) => {
    try {
      const data = await api.getCurriculum(countryId)
      setCurriculum(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    await Promise.all([refreshProgress(), loadCountries()])
    setLoading(false)
  }, [refreshProgress, loadCountries])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleRetry = async () => {
    if (selectedCountryId) {
      await loadAll()
      await loadCurriculum(selectedCountryId)
    } else {
      await loadAll()
    }
  }

  const handleSelectCountry = async (countryId) => {
    setSelectedCountryId(countryId)
    setCurriculum(null)
    await loadCurriculum(countryId)
  }

  const handleBackToCountries = () => {
    setSelectedCountryId(null)
    setCurriculum(null)
    setActiveLesson(null)
    setActiveDuel(null)
    setPendingDuel(null)
    setDuelPhase(null)
  }

  const handleLessonClick = (lesson) => {
    if (lesson.is_unlocked && !lesson.is_completed) {
      setActiveLesson(lesson)
    }
  }

  /* Refresh data after the lesson finishes, but keep the player mounted
     so the celebration / duel-result screen stays visible. */
  const handleLessonFinished = useCallback(async () => {
    await refreshProgress()
    await loadCountries()
    if (selectedCountryId) await loadCurriculum(selectedCountryId)
  }, [refreshProgress, loadCountries, selectedCountryId, loadCurriculum])

  /* Exit the player entirely (✕ or "Back to path"). */
  const handleLessonExit = useCallback(async () => {
    await handleLessonFinished()
    setActiveLesson(null)
    setActiveDuel(null)
    setPendingDuel(null)
    setDuelPhase(null)
  }, [handleLessonFinished])

  /* ── Cook-Off: find an opponent, then race ── */
  const handleCookOff = async () => {
    setDuelPhase('searching')
    try {
      await new Promise((r) => setTimeout(r, 1100)) // simulate matchmaking
      const data = await api.startDuel(selectedCountryId)
      setPendingDuel(data)
      setDuelPhase('found')
    } catch (err) {
      setDuelPhase(null)
      setError(err.message)
    }
  }

  const handleBeginDuel = () => {
    if (!pendingDuel) return
    setActiveDuel(pendingDuel.duel)
    setActiveLesson(pendingDuel.lesson)
    setDuelPhase(null)
    setPendingDuel(null)
  }

  const viewKey = activeLesson
    ? `lesson-${activeLesson.id}`
    : selectedCountryId
      ? `tree-${selectedCountryId}`
      : 'home'

  const playerLevel = progress ? Math.floor(progress.xp / 100) + 1 : 1

  return (
    <div className="min-h-screen pb-16">
      <TopBar
        progress={progress}
        onBackToCountries={handleBackToCountries}
        showBack={!!selectedCountryId && !activeLesson && !loading}
        onProgressChange={setProgress}
      />

      {loading ? (
        <HomeSkeleton />
      ) : error && !activeLesson ? (
        <ErrorCard error={error} onRetry={handleRetry} />
      ) : activeLesson ? (
        /* Full-screen player — NOT wrapped in an animated div:
           the fade-up transform would become the containing block for
           position:fixed and collapse the player. */
        <LessonPlayer
          key={`lesson-${activeLesson.id}`}
          lesson={activeLesson}
          duel={activeDuel}
          progress={progress}
          onExit={handleLessonExit}
          onProgressChange={setProgress}
          onComplete={handleLessonFinished}
        />
      ) : selectedCountryId && curriculum ? (
        <div key={viewKey} className="animate-fade-up">
          <SkillTree
            curriculum={curriculum}
            onLessonClick={handleLessonClick}
            onSwitchCountry={handleBackToCountries}
            onCookOff={handleCookOff}
          />
        </div>
      ) : (
        <div key={viewKey} className="animate-fade-up">
          <CountrySelector countries={countries} onSelect={handleSelectCountry} />
        </div>
      )}

      <DuelOverlay
        phase={duelPhase}
        pendingDuel={pendingDuel}
        playerLevel={playerLevel}
        onBegin={handleBeginDuel}
        onCancel={() => {
          setDuelPhase(null)
          setPendingDuel(null)
        }}
      />
    </div>
  )
}
