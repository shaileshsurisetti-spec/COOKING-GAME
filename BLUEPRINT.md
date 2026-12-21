# BLUEPRINT.md — Culinary Duo

> Source of truth for architecture, API, database schema, and design tokens.
> Future coding sessions MUST read this file first and keep changes synchronized with it.

---

## 1. Product Overview

**Culinary Duo** is a Duolingo-style gamified cooking learning platform.
Users pick a country, then progress through units and lessons — from spices and
preparation skills, through base techniques, to guided timed recipes.
Lessons are unlocked **sequentially** (lesson 1 unlocked by default; each next
lesson unlocks when the previous one is completed).

---

## 2. Architecture

```
COOKING-GAME/
├── BLUEPRINT.md          ← this file
├── README.md             ← Windows quick-start
├── .gitignore
├── backend/              ← FastAPI + SQLAlchemy + SQLite (port 8000)
│   ├── requirements.txt
│   ├── database.py       ← engine, SessionLocal, Base, get_db
│   ├── models.py         ← SQLAlchemy models
│   ├── schemas.py        ← Pydantic response models
│   ├── seed.py           ← rich seed data (runs on startup if DB empty)
│   └── main.py           ← FastAPI app + REST endpoints + CORS
└── frontend/             ← React (Vite) + Tailwind + lucide-react (port 5173)
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api.js        ← fetch wrapper → relative /api/* (Vite proxies to :8000)
        └── components/
            ├── TopBar.jsx          ← sticky header: country switcher, streak, XP, hearts
            ├── CountrySelector.jsx ← flag/tagline/progress grid
            ├── SkillTree.jsx       ← Duolingo-style winding path per unit
            └── LessonPlayer.jsx    ← full-screen quiz + guided cooking player
```

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy 2.x, Pydantic 2, Uvicorn.
- **Database**: SQLite file `backend/culinary_duo.db` (auto-created, seeded on startup).
- **Frontend**: React 18 via Vite, Tailwind CSS 3, lucide-react icons.
- **CORS**: allows `http://localhost:5173` and `http://127.0.0.1:5173`.

---

## 3. Database Schema (models.py)

| Table | Columns |
|---|---|
| `countries` | `id`, `name`, `flag_emoji`, `description`, `tagline` |
| `units` | `id`, `country_id` → countries, `order_index`, `title`, `description` |
| `lessons` | `id`, `unit_id` → units, `order_index`, `title`, `xp_reward`, `lesson_type` (`"quiz"` \| `"cooking"`) |
| `steps` | `id`, `lesson_id` → lessons, `order_index`, `step_type` (`"mcq"` \| `"match"` \| `"cook_timer"` \| `"cook_instruction"`), `prompt_text`, `options_json` (JSON string), `correct_answer`, `explanation`, `timer_seconds` (nullable), `chef_tip` |
| `user_progress` | `id` (default user `1`), `xp` (default `0`), `streak_days` (default `1`), `hearts` (default `5`, max `5`), `completed_lesson_ids_json` (JSON list) |
| `duels` | Cook-Off races: `id`, `user_id`, `lesson_id`, `country_id`, `opponent_name`, `opponent_emoji`, `opponent_level`, `opponent_step_seconds_json` (per-step race schedule), `status` (`active/won/lost`), `player_seconds`, `xp_awarded`, `created_at` |

Relationships: `Country 1—N Unit 1—N Lesson 1—N Step`, cascade delete-orphan.
Single default user row with `id = 1`.

### Seed Data (declarative `CONTENT` list in seed.py, incremental per country)
- **8 countries, 27 lessons, 129 steps**: 🇮🇳 India (5 lessons), 🇮🇹 Italy (4),
  🇲🇽 Mexico, 🇯🇵 Japan, 🇹🇭 Thailand, 🇫🇷 France, 🇨🇳 China, 🇲🇦 Morocco (3 each).
- Idempotent **per country by name**: databases seeded with the old 2-country
  content simply gain the 6 new countries on next startup; existing rows untouched.

---

## 4. REST API (main.py)

Base URL: `http://localhost:8000/api`

> **Proxy note:** `frontend/src/api.js` uses relative `/api/...` URLs. The Vite
> dev server proxies them to `http://127.0.0.1:8000` (see `vite.config.js`
> `server.proxy`), so the browser never calls the API host directly — required
> for hosted previews and works identically on localhost.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/countries` | Countries + total/completed lesson counts + `completion_percentage` |
| GET | `/api/countries/{country_id}/curriculum` | Nested units → lessons → steps + `is_unlocked` / `is_completed` flags |
| GET | `/api/lessons/{lesson_id}` | Full lesson metadata + ordered steps |
| GET | `/api/progress` | Current user `xp`, `streak_days`, `hearts`, `completed_lesson_ids` |
| POST | `/api/progress/lose-heart` | Decrement hearts (min 0) |
| POST | `/api/progress/refill-hearts` | Refill hearts to 5 |
| POST | `/api/lessons/{lesson_id}/complete` | Mark complete, award `xp_reward`, return updated progress |
| POST | `/api/duels/start` | Body `{country_id?}` → matchmaking: picks the best unlocked lesson, generates a same-level opponent + per-step race schedule → `{duel, lesson}` |
| POST | `/api/duels/{duel_id}/complete` | Body `{elapsed_seconds, won}` → records result, awards **25 XP (win) / 10 XP (loss)** once → `{duel, xp_awarded, progress}` |

`GET /api/progress` also returns `duels_played` / `duels_won` (TopBar 🏆 pill).

**Unlock rule**: first lesson of the curriculum is unlocked by default; lesson *n*
is unlocked when lesson *n-1* (global order across units) is in
`completed_lesson_ids`.

---

## 5. Color Palette (Tailwind tokens + CSS vars)

Design direction: **"Warm kitchen, editorial, tactile"** — cookbook-meets-game.
All hex values live ONLY in `tailwind.config.js` and `src/index.css`.

| Token | Hex | Usage |
|---|---|---|
| `forest` | `#15370D` | Primary buttons, active lesson nodes, headers, primary text |
| `forest-press` | `#0B2107` | 3D button/node bottom shade |
| `sage` | `#728E6D` | Completed nodes, progress-bar fills, secondary borders/badges |
| `sage-deep` / `sage-press` | `#4E6B48` / `#3E5639` | Hover / press shade |
| `gold` | `#E5CD82` | XP rewards, streak highlights, unit milestone banners |
| `gold-press` | `#C9B36A` | Gold button bottom shade |
| `cream` | `#FFF2B4` | Page background (+ paper-grain feTurbulence noise @4%) |
| `cream-light` | `#FFFBE0` | Card surfaces |
| `ember` | `#C8553D` | Errors and hearts only (sparingly) |

Texture rules: cards = 1.5px Forest border, 20px radius, hard `0 4px 0` press
shadow (compresses on `:active`); buttons = chunky 3D press (4px darker bottom,
translateY on active); `prefers-reduced-motion` kills pulses/bobbing/confetti.
Typography: Fraunces (display, 600–900, tight tracking) + Inter (body 400–600),
`tabular-nums` on all numbers.

---

## 6. Frontend State & Flow

1. `App.jsx` loads `GET /api/progress` on mount, then shows `CountrySelector`
   (or the selected country's `SkillTree`).
2. `TopBar` is sticky: country switcher (back), streak flame, XP badge,
   hearts. If hearts reach 0, a **Refill Hearts** modal appears.
3. `SkillTree` renders unit banners (gold milestone) and winding nodes:
   **Locked 🔒** (sage outline), **Current ⭐** (forest, pulsing), **Completed ✅**
   (sage fill).
4. `LessonPlayer` is full-screen with a top progress bar:
   - `mcq` / `match` steps → instant green/red feedback + chef explanation;
     wrong answer calls `POST /api/progress/lose-heart`.
   - `cook_instruction` → large readable card + chef tip → Continue.
   - `cook_timer` → Start/Pause/Reset countdown + audio beep (WebAudio) on 0.
5. Finishing the last step calls `POST /api/lessons/{id}/complete`, awards XP,
   shows a celebration card, and unlocks the next lesson.

---

## 7. Conventions

- All API calls go through `frontend/src/api.js` (`request()` helper).
- Lesson types: `quiz` and `cooking` (both may mix step types).
- XP: 20–55 per lesson. Hearts: 5 max, lose 1 per wrong answer, refill via modal.
- Windows-first run instructions live in `README.md`.
