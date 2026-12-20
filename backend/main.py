from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Country, Lesson, Step, Unit, UserProgress
from schemas import CountryOut, CurriculumLessonOut, CurriculumOut, CurriculumUnitOut, LessonOut, ProgressOut, StepOut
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


import json


def parse_completed(user: UserProgress) -> list:
    try:
        ids = json.loads(user.completed_lesson_ids_json or "[]")
        return ids if isinstance(ids, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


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
    return ProgressOut(
        id=user.id,
        xp=user.xp,
        streak_days=user.streak_days,
        hearts=user.hearts,
        completed_lesson_ids=parse_completed(user),
    )


@app.post("/api/progress/lose-heart", response_model=ProgressOut)
def lose_heart(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    if user.hearts > 0:
        user.hearts -= 1
    db.commit()
    db.refresh(user)
    return ProgressOut(
        id=user.id,
        xp=user.xp,
        streak_days=user.streak_days,
        hearts=user.hearts,
        completed_lesson_ids=parse_completed(user),
    )


@app.post("/api/progress/refill-hearts", response_model=ProgressOut)
def refill_hearts(db: Session = Depends(get_db)):
    user = get_user_progress(db)
    user.hearts = 5
    db.commit()
    db.refresh(user)
    return ProgressOut(
        id=user.id,
        xp=user.xp,
        streak_days=user.streak_days,
        hearts=user.hearts,
        completed_lesson_ids=parse_completed(user),
    )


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

    return ProgressOut(
        id=user.id,
        xp=user.xp,
        streak_days=user.streak_days,
        hearts=user.hearts,
        completed_lesson_ids=parse_completed(user),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
