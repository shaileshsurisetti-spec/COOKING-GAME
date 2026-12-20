import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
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
        <svg
          viewBox="0 0 96 96"
          className="mx-auto h-24 w-24"
          aria-hidden="true"
        >
          <circle cx="48" cy="48" r="44" className="fill-cream" stroke="var(--forest)" strokeWidth="2.5" />
          <path
            d="M30 52 h36 v14 a10 10 0 0 1 -10 10 H40 a10 10 0 0 1 -10 -10 z"
            className="fill-cream-light"
            stroke="var(--forest)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M66 56 h6 a6 6 0 0 1 0 12 h-6"
            fill="none"
            stroke="var(--forest)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M34 52 q14 -8 28 0"
            fill="none"
            stroke="var(--ember)"
            strokeWidth="3"
            strokeLinecap="round"
          />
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

export default function App() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(null)
  const [countries, setCountries] = useState([])
  const [selectedCountryId, setSelectedCountryId] = useState(null)
  const [curriculum, setCurriculum] = useState(null)
  const [activeLesson, setActiveLesson] = useState(null)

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
  }

  const handleLessonClick = (lesson) => {
    if (lesson.is_unlocked && !lesson.is_completed) {
      setActiveLesson(lesson)
    }
  }

  const handleLessonComplete = async () => {
    await refreshProgress()
    await loadCountries()
    if (selectedCountryId) await loadCurriculum(selectedCountryId)
    setActiveLesson(null)
  }

  const viewKey = activeLesson
    ? `lesson-${activeLesson.id}`
    : selectedCountryId
      ? `tree-${selectedCountryId}`
      : 'home'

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
      ) : error ? (
        <ErrorCard error={error} onRetry={handleRetry} />
      ) : activeLesson ? (
        <div key={viewKey} className="animate-fade-up">
          <LessonPlayer
            lesson={activeLesson}
            progress={progress}
            onExit={handleLessonComplete}
            onProgressChange={setProgress}
            onComplete={handleLessonComplete}
          />
        </div>
      ) : selectedCountryId && curriculum ? (
        <div key={viewKey} className="animate-fade-up">
          <SkillTree
            curriculum={curriculum}
            onLessonClick={handleLessonClick}
            onSwitchCountry={handleBackToCountries}
          />
        </div>
      ) : (
        <div key={viewKey} className="animate-fade-up">
          <CountrySelector countries={countries} onSelect={handleSelectCountry} />
        </div>
      )}
    </div>
  )
}
