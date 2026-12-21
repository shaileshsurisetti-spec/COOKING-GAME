# 👩‍🍳 Culinary Duo

A **Duolingo-style gamified cooking learning platform**. Pick a country, then
cook your way from foundational spices and prep skills → base sauces → full
guided recipes with timers. Earn XP, keep your streak alive, and protect your
hearts ❤️.

| Stack | Details |
|---|---|
| **Backend** | Python · FastAPI · SQLAlchemy · Pydantic · Uvicorn · SQLite (`culinary_duo.db`) — port **8000** |
| **Frontend** | React (Vite) · Tailwind CSS · lucide-react — port **5173** |
| **Content** | **8 cuisines** — 🇮🇳 India, 🇮🇹 Italy, 🇲🇽 Mexico, 🇯🇵 Japan, 🇹🇭 Thailand, 🇫🇷 France, 🇨🇳 China, 🇲🇦 Morocco — 27 lessons, 129 interactive steps |

---

## 📦 Features

- **Country selection** with flags, taglines, and live progress bars
- **Duolingo-style skill tree** — winding vertical path with Locked 🔒 / Active ⭐ / Completed ✅ nodes, grouped under gold unit banners
- **Sequential unlocks** — lesson 1 is always open; each next lesson unlocks when the previous one is completed
- **Interactive lessons**
  - Multiple-choice quizzes with instant green/red feedback + chef explanations
  - Match-the-pair exercises
  - Guided cooking cards with large instructions + chef tips
  - Start/Pause/Reset countdown timers with an audio beep when time's up
- **Gamification** — XP rewards, day streak, 5 hearts (lose one per wrong answer, refill modal when you hit 0)
- **⚔ Cook-Off duels** — race a same-level opponent through the same recipe: twin live progress bars, race clock, and a Victory/Defeat screen (win +25 XP, loss +10 XP)

---

## 🖥️ Windows Setup & Run

> Requires **Python 3.10+** and **Node.js 18+** installed.

### 1. Backend (terminal window #1)

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000
```

- The API runs at `http://localhost:8000` (interactive docs at `/docs`).
- `python seed.py` seeds India + Italy instantly; the server also auto-seeds
  on startup if `culinary_duo.db` is missing or empty.

### 2. Frontend (terminal window #2)

```powershell
cd frontend
npm install
npm run dev
```

- The app opens at **`http://localhost:5173`** (Vite starts it for you).

### 3. Play

Open <http://localhost:5173> in your browser, pick 🇮🇳 India or 🇮🇹 Italy, and
start cooking! 🍳

---

## 🧪 API Quick Reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/countries` | Countries + completion % |
| GET | `/api/countries/{id}/curriculum` | Nested units/lessons/steps + unlock flags |
| GET | `/api/lessons/{id}` | Lesson metadata + ordered steps |
| GET | `/api/progress` | XP, streak, hearts, completed lesson IDs |
| POST | `/api/progress/lose-heart` | −1 heart (min 0) |
| POST | `/api/progress/refill-hearts` | Refill to 5 |
| POST | `/api/lessons/{id}/complete` | Complete lesson, award XP |

---

## 🎨 Color Palette

| Role | Hex |
|---|---|
| Deep Forest Green — primary buttons, active nodes, headers | `#15370D` |
| Muted Sage — completed nodes, progress fills, badges | `#728E6D` |
| Soft Warm Gold — XP, streaks, unit banners | `#E5CD82` |
| Soft Cream — backgrounds, soft cards, callouts | `#FFF2B4` |

See [`BLUEPRINT.md`](BLUEPRINT.md) for the full architecture, DB schema, and
API contract.

---

## 📂 Project Structure

```
├── BLUEPRINT.md          # Architecture + schema + palette (read me first)
├── README.md             # This file
├── .gitignore
├── backend/              # FastAPI (port 8000)
│   ├── requirements.txt
│   ├── database.py       # engine + session + Base
│   ├── models.py         # Country, Unit, Lesson, Step, UserProgress
│   ├── schemas.py        # Pydantic response models
│   ├── seed.py           # rich seed data (auto-runs if DB empty)
│   └── main.py           # REST endpoints + CORS + startup seeding
└── frontend/             # React + Vite + Tailwind (port 5173)
    ├── package.json · index.html · vite.config.js
    ├── tailwind.config.js · postcss.config.js
    └── src/
        ├── main.jsx · App.jsx · index.css · api.js
        └── components/
            ├── TopBar.jsx · CountrySelector.jsx
            ├── SkillTree.jsx · LessonPlayer.jsx
```
