import { useCallback, useEffect, useState } from 'react'
import api from './api.js'
import TopBar from './components/TopBar.jsx'
import CountrySelector from './components/CountrySelector.jsx'
import SkillTree from './components/SkillTree.jsx'
import LessonPlayer from './components/LessonPlayer.jsx'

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
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      await Promise.all([refreshProgress(), loadCountries()])
      setLoading(false)
    })()
  }, [refreshProgress, loadCountries])

  const handleSelectCountry = async (countryId) => {
    setSelectedCountryId(countryId)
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-float text-6xl">🍳</div>
          <p className="mt-4 font-display text-xl font-bold text-forest">
            Warming up the kitchen…
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-16">
      <TopBar
        progress={progress}
        onBackToCountries={handleBackToCountries}
        showBack={!!selectedCountryId && !activeLesson}
        onProgressChange={setProgress}
      />

      {error && (
        <div className="mx-auto mt-4 max-w-3xl px-4">
          <div className="rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            {error}
          </div>
        </div>
      )}

      {activeLesson ? (
        <LessonPlayer
          lesson={activeLesson}
          progress={progress}
          onExit={handleLessonComplete}
          onProgressChange={setProgress}
          onComplete={handleLessonComplete}
        />
      ) : selectedCountryId && curriculum ? (
        <SkillTree
          curriculum={curriculum}
          onLessonClick={handleLessonClick}
          onSwitchCountry={handleBackToCountries}
        />
      ) : (
        <CountrySelector
          countries={countries}
          onSelect={handleSelectCountry}
        />
      )}
    </div>
  )
}
