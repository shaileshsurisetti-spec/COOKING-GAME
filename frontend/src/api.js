// All requests are relative (`/api/...`). The Vite dev server proxies them to
// the FastAPI backend at http://localhost:8000 (see vite.config.js), so the
// browser never has to reach the API host directly — this works both on the
// local Windows setup and in the hosted preview.
const API_BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText)
    throw new Error(`API ${res.status}: ${detail}`)
  }
  return res.json()
}

export const api = {
  getCountries: () => request('/countries'),
  getCurriculum: (countryId) => request(`/countries/${countryId}/curriculum`),
  getLesson: (lessonId) => request(`/lessons/${lessonId}`),
  getProgress: () => request('/progress'),
  loseHeart: () => request('/progress/lose-heart', { method: 'POST' }),
  refillHearts: () => request('/progress/refill-hearts', { method: 'POST' }),
  completeLesson: (lessonId) =>
    request(`/lessons/${lessonId}/complete`, { method: 'POST' }),
  // Cook-Off duel mode
  startDuel: (countryId) =>
    request('/duels/start', {
      method: 'POST',
      body: JSON.stringify({ country_id: countryId ?? null }),
    }),
  completeDuel: (duelId, payload) =>
    request(`/duels/${duelId}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export default api
