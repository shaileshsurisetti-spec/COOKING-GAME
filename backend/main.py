import json
import random
from typing import List

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Country, Duel, Lesson, Step, Unit, UserProgress
from schemas import (
    CountryOut,
    CurriculumLessonOut,
    CurriculumOut,
    CurriculumUnitOut,
    DuelCompleteIn,
    DuelOut,
    DuelResultOut,
    DuelStartIn,
    DuelStartOut,
    LessonOut,
    ProgressOut,
    StepOut,
)
from seed import seed_database

app = FastAPI(title="Culinary Duo API", description="Gamified cooking learning platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    seed_database()


def get_user_progress(db: Session) -> UserProgress:
    user = db.query(UserProgress).filter(UserProgress.id == 1).first()
    if not user:
        user = UserProgress(id=1, xp=0, streak_days=1, hearts=5, completed_lesson_ids_json="[]")
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def parse_completed(user: UserProgress) -> list:
    try:
        ids = json.loads(user.completed_lesson_ids_json or "[]")
        return ids if isinstance(ids, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def duel_stats(db: Session) -> tuple:
    played = (
        db.query(Duel)
        .filter(Duel.user_id == 1, Duel.status.in_(["won", "lost"]))
        .count()
    )
    won = db.query(Duel).filter(Duel.user_id == 1, Duel.status == "won").count()
    return played, won


def progress_out(user: UserProgress, db: Session) -> ProgressOut:
    played, won = duel_stats(db)
    return ProgressOut(
        id=user.id,
        xp=user.xp,
        streak_days=user.streak_days,
        hearts=user.hearts,
        completed_lesson_ids=parse_completed(user),
        duels_played=played,
        duels_won=won,
    )


def step_to_out(step: Step) -> StepOut:
    return StepOut(
        id=step.id,
        order_index=step.order_index,
        step_type=step.step_type,
        prompt_text=step.prompt_text,
        options_json=step.options_json,
        correct_answer=step.correct_answer,
        explanation=step.explanation,
        timer_seconds=step.timer_seconds,
        chef_tip=step.chef_tip,
    )


def lesson_to_out(lesson: Lesson) -> LessonOut:
    steps = sorted(lesson.steps, key=lambda s: s.order_index)
    return LessonOut(
        id=lesson.id,
        order_index=lesson.order_index,
        title=lesson.title,
        xp_reward=lesson.xp_reward,
        lesson_type=lesson.lesson_type,
        steps=[step_to_out(s) for s in steps],
    )


@app.get("/api/countries", response_model=list[CountryOut])
def list_countries(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    completed = set(parse_completed(user))
    countries = db.query(Country).order_by(Country.id).all()
    result = []
    for country in countries:
        lessons = db.query(Lesson).join(Unit).filter(Unit.country_id == country.id).all()
        total = len(lessons)
        done = sum(1 for les in lessons if les.id in completed)
        pct = round((done / total) * 100, 1) if total > 0 else 0.0
        result.append(
            CountryOut(
                id=country.id,
                name=country.name,
                flag_emoji=country.flag_emoji,
                description=country.description,
                tagline=country.tagline,
                total_lessons=total,
                completed_lessons=done,
                completion_percentage=pct,
            )
        )
    return result


@app.get("/api/countries/{country_id}/curriculum", response_model=CurriculumOut)
def get_curriculum(country_id: int, db: Session = Depends(get_db)):
    user = get_user_progress(db)
    completed = set(parse_completed(user))
    country = db.query(Country).filter(Country.id == country_id).first()
    if not country:
        raise HTTPException(status_code=404, detail="Country not found")

    units = (
        db.query(Unit)
        .filter(Unit.country_id == country_id)
        .order_by(Unit.order_index)
        .all()
    )

    # Flatten all lessons across units in global order (units sorted, then lessons within)
    all_lessons = []
    for unit in units:
        lessons = sorted(unit.lessons, key=lambda l: l.order_index)
        for lesson in lessons:
            all_lessons.append(lesson)

    # Unlock logic: first lesson unlocked by default; subsequent unlock when previous is completed
    unlocked_ids = set()
    for idx, lesson in enumerate(all_lessons):
        if idx == 0:
            unlocked_ids.add(lesson.id)
        else:
            if all_lessons[idx - 1].id in completed:
                unlocked_ids.add(lesson.id)

    unit_outs = []
    for unit in units:
        lessons = sorted(unit.lessons, key=lambda l: l.order_index)
        lesson_outs = []
        for lesson in lessons:
            steps = sorted(lesson.steps, key=lambda s: s.order_index)
            lesson_outs.append(
                CurriculumLessonOut(
                    id=lesson.id,
                    order_index=lesson.order_index,
                    title=lesson.title,
                    xp_reward=lesson.xp_reward,
                    lesson_type=lesson.lesson_type,
                    is_completed=lesson.id in completed,
                    is_unlocked=lesson.id in unlocked_ids,
                    steps=[step_to_out(s) for s in steps],
                )
            )
        unit_outs.append(
            CurriculumUnitOut(
                id=unit.id,
                order_index=unit.order_index,
                title=unit.title,
                description=unit.description,
                lessons=lesson_outs,
            )
        )

    total = len(all_lessons)
    done = sum(1 for les in all_lessons if les.id in completed)
    pct = round((done / total) * 100, 1) if total > 0 else 0.0
    country_out = CountryOut(
        id=country.id,
        name=country.name,
        flag_emoji=country.flag_emoji,
        description=country.description,
        tagline=country.tagline,
        total_lessons=total,
        completed_lessons=done,
        completion_percentage=pct,
    )
    return CurriculumOut(country=country_out, units=unit_outs)


@app.get("/api/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(lesson_id: int, db: Session = Depends(get_db)):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson_to_out(lesson)


@app.get("/api/progress", response_model=ProgressOut)
def get_progress(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    return progress_out(user, db)


@app.post("/api/progress/lose-heart", response_model=ProgressOut)
def lose_heart(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    if user.hearts > 0:
        user.hearts -= 1
    db.commit()
    db.refresh(user)
    return progress_out(user, db)


@app.post("/api/progress/refill-hearts", response_model=ProgressOut)
def refill_hearts(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    user.hearts = 5
    db.commit()
    db.refresh(user)
    return progress_out(user, db)


@app.post("/api/lessons/{lesson_id}/complete", response_model=ProgressOut)
def complete_lesson(lesson_id: int, db: Session = Depends(get_db)):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    user = get_user_progress(db)
    completed = parse_completed(user)
    if lesson_id not in completed:
        completed.append(lesson_id)
        user.completed_lesson_ids_json = json.dumps(completed)
        user.xp += lesson.xp_reward
        db.commit()
        db.refresh(user)

    return progress_out(user, db)


# ──────────────────────────────────────────────────────────────
# Cook-Off: race an opponent of the same level through one recipe
# ──────────────────────────────────────────────────────────────

OPPONENTS = [
    ("Chef Marco", "👨‍🍳"),
    ("Chef Yuki", "👩‍🍳"),
    ("Chef Amara", "🧑‍🍳"),
    ("Chef Pierre", "👨‍🍳"),
    ("Chef Ling", "👩‍🍳"),
    ("Chef Farah", "🧑‍🍳"),
    ("Chef Diego", "👨‍🍳"),
    ("Chef Sofia", "👩‍🍳"),
    ("Chef Raj", "👨‍🍳"),
    ("Chef Luca", "🧑‍🍳"),
]


def _build_opponent_schedule(steps: list, level: int) -> List[float]:
    """Seconds the opponent needs per step — fair at the same level, with
    human-ish jitter. Higher levels cook a touch faster."""
    factor = max(0.7, 1.1 - (level - 1) * 0.03)
    schedule = []
    for s in steps:
        if s.step_type == "mcq":
            base = random.uniform(6, 10)
        elif s.step_type == "match":
            base = random.uniform(11, 16)
        elif s.step_type == "cook_timer":
            base = (s.timer_seconds or 30) * random.uniform(0.55, 0.85)
        else:
            base = random.uniform(5, 9)
        schedule.append(round(base * factor * random.uniform(0.92, 1.1), 1))
    return schedule


def _pick_duel_lesson(db: Session, country_id, completed: set):
    """Pick a cooking lesson that is unlocked (or closest to it)."""
    q = db.query(Lesson).join(Unit)
    if country_id:
        q = q.filter(Unit.country_id == country_id)
    lessons = q.order_by(Unit.order_index, Lesson.order_index).all()
    if not lessons:
        raise HTTPException(status_code=404, detail="No lessons available")

    # Sequential unlock within this set
    unlocked = set()
    for i, les in enumerate(lessons):
        if i == 0 or lessons[i - 1].id in completed:
            unlocked.add(les.id)

    pending = [l for l in lessons if l.id not in completed]
    cooking_pending = [l for l in pending if l.lesson_type == "cooking"]
    unlocked_pending = [l for l in pending if l.id in unlocked]
    unlocked_cooking = [l for l in unlocked_pending if l.lesson_type == "cooking"]

    if unlocked_cooking:
        return unlocked_cooking[0]
    if unlocked_pending:
        return unlocked_pending[0]
    if cooking_pending:
        return cooking_pending[0]
    if pending:
        return pending[0]
    # Everything complete → replay a random cooking lesson
    cooking = [l for l in lessons if l.lesson_type == "cooking"] or lessons
    return random.choice(cooking)


@app.post("/api/duels/start", response_model=DuelStartOut)
def start_duel(body: DuelStartIn, db: Session = Depends(get_db)):
    user = get_user_progress(db)
    completed = set(parse_completed(user))
    lesson = _pick_duel_lesson(db, body.country_id, completed)
    level = user.xp // 100 + 1
    name, emoji = random.choice(OPPONENTS)
    schedule = _build_opponent_schedule(
        sorted(lesson.steps, key=lambda s: s.order_index), level
    )

    duel = Duel(
        user_id=user.id,
        lesson_id=lesson.id,
        country_id=body.country_id or lesson.unit.country_id,
        opponent_name=name,
        opponent_emoji=emoji,
        opponent_level=level,
        opponent_step_seconds_json=json.dumps(schedule),
        status="active",
    )
    db.add(duel)
    db.commit()
    db.refresh(duel)

    try:
        schedule_out = [float(x) for x in json.loads(duel.opponent_step_seconds_json)]
    except (json.JSONDecodeError, TypeError):
        schedule_out = []

    return DuelStartOut(
        duel=DuelOut(
            id=duel.id,
            lesson_id=duel.lesson_id,
            country_id=duel.country_id,
            opponent_name=duel.opponent_name,
            opponent_emoji=duel.opponent_emoji,
            opponent_level=duel.opponent_level,
            opponent_step_seconds=schedule_out,
            status=duel.status,
            player_seconds=duel.player_seconds,
            xp_awarded=duel.xp_awarded,
        ),
        lesson=lesson_to_out(lesson),
    )


@app.post("/api/duels/{duel_id}/complete", response_model=DuelResultOut)
def complete_duel(duel_id: int, body: DuelCompleteIn, db: Session = Depends(get_db)):
    duel = db.query(Duel).filter(Duel.id == duel_id).first()
    if not duel:
        raise HTTPException(status_code=404, detail="Duel not found")
    if duel.user_id != 1:
        raise HTTPException(status_code=403, detail="Not your duel")

    user = get_user_progress(db)
    if duel.status == "active":
        duel.status = "won" if body.won else "lost"
        duel.player_seconds = int(round(body.elapsed_seconds))
        duel.xp_awarded = 25 if body.won else 10
        user.xp += duel.xp_awarded
        db.commit()
        db.refresh(duel)
        db.refresh(user)

    try:
        schedule_out = [float(x) for x in json.loads(duel.opponent_step_seconds_json)]
    except (json.JSONDecodeError, TypeError):
        schedule_out = []

    return DuelResultOut(
        duel=DuelOut(
            id=duel.id,
            lesson_id=duel.lesson_id,
            country_id=duel.country_id,
            opponent_name=duel.opponent_name,
            opponent_emoji=duel.opponent_emoji,
            opponent_level=duel.opponent_level,
            opponent_step_seconds=schedule_out,
            status=duel.status,
            player_seconds=duel.player_seconds,
            xp_awarded=duel.xp_awarded,
        ),
        xp_awarded=duel.xp_awarded,
        progress=progress_out(user, db),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
