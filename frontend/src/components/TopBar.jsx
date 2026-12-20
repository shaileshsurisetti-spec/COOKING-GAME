import { useState } from 'react'
import { ChevronLeft, Flame, Heart, Star, X, RefreshCw } from 'lucide-react'
import api from '../api.js'

export default function TopBar({ progress, onBackToCountries, showBack, onProgressChange }) {
  const [showRefill, setShowRefill] = useState(false)
  const [refilling, setRefilling] = useState(false)

  const hearts = progress?.hearts ?? 5
  const xp = progress?.xp ?? 0
  const streak = progress?.streak_days ?? 1
  const outOfHearts = hearts <= 0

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
      <header className="sticky top-0 z-40 border-b-2 border-forest/15 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            {showBack ? (
              <button
                onClick={onBackToCountries}
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-forest/20 bg-white text-forest transition hover:border-forest hover:bg-white/80"
                aria-label="Back to countries"
              >
                <ChevronLeft size={20} />
              </button>
            ) : (
              <span className="text-2xl">👩‍🍳</span>
            )}
            <span className="font-display text-lg font-extrabold tracking-tight text-forest sm:text-xl">
              Culinary Duo
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className="badge border-2 border-gold/70 bg-gold/40 text-forest"
              title="Day streak"
            >
              <Flame size={16} className="text-[#C26A1B]" />
              {streak}
            </span>

            <span
              className="badge border-2 border-forest/20 bg-white text-forest"
              title="Total XP"
            >
              <Star size={16} className="fill-gold text-forest" />
              {xp} XP
            </span>

            <button
              onClick={() => outOfHearts && setShowRefill(true)}
              disabled={!outOfHearts}
              className={`badge border-2 transition ${
                outOfHearts
                  ? 'border-red-300 bg-red-50 text-red-700 cursor-pointer animate-pulse'
                  : 'border-forest/20 bg-white text-forest cursor-default'
              }`}
              title={outOfHearts ? 'Out of hearts — tap to refill' : 'Hearts'}
            >
              <Heart
                size={16}
                className={outOfHearts ? 'fill-red-500 text-red-500' : 'fill-red-400 text-red-500'}
              />
              {hearts}/5
            </button>
          </div>
        </div>
      </header>

      {showRefill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-sm animate-pop-in p-6 text-center">
            <button
              onClick={() => setShowRefill(false)}
              className="absolute right-4 top-4 text-forest/50 hover:text-forest"
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <Heart size={34} className="fill-red-500 text-red-500" />
            </div>
            <h2 className="text-2xl font-extrabold text-forest">Out of Hearts!</h2>
            <p className="mt-2 text-sm font-medium text-forest/70">
              Refill your hearts to keep learning. You're doing great — every chef
              burns a dish now and then.
            </p>
            <button
              onClick={handleRefill}
              disabled={refilling}
              className="btn-gold mt-5 w-full"
            >
              <RefreshCw size={18} />
              {refilling ? 'Refilling…' : 'Refill Hearts (5/5)'}
            </button>
            <button
              onClick={() => setShowRefill(false)}
              className="mt-3 w-full py-2 text-sm font-semibold text-forest/60 hover:text-forest"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}
    </>
  )
}
