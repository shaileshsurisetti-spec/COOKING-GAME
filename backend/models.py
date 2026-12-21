from datetime import datetime

from sqlalchemy import Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from database import Base


class Country(Base):
    __tablename__ = "countries"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    flag_emoji = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    tagline = Column(String, nullable=False)

    units = relationship("Unit", back_populates="country", cascade="all, delete-orphan")


class Unit(Base):
    __tablename__ = "units"

    id = Column(Integer, primary_key=True, index=True)
    country_id = Column(Integer, ForeignKey("countries.id"), nullable=False)
    order_index = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)

    country = relationship("Country", back_populates="units")
    lessons = relationship("Lesson", back_populates="unit", cascade="all, delete-orphan")


class Lesson(Base):
    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True, index=True)
    unit_id = Column(Integer, ForeignKey("units.id"), nullable=False)
    order_index = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    xp_reward = Column(Integer, nullable=False, default=20)
    lesson_type = Column(String, nullable=False)  # "quiz" or "cooking"

    unit = relationship("Unit", back_populates="lessons")
    steps = relationship("Step", back_populates="lesson", cascade="all, delete-orphan")


class Step(Base):
    __tablename__ = "steps"

    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    order_index = Column(Integer, nullable=False)
    step_type = Column(String, nullable=False)  # "mcq", "match", "cook_timer", "cook_instruction"
    prompt_text = Column(Text, nullable=False)
    options_json = Column(Text, nullable=True)  # JSON string for quizzes
    correct_answer = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    timer_seconds = Column(Integer, nullable=True)  # for cooking steps
    chef_tip = Column(Text, nullable=True)

    lesson = relationship("Lesson", back_populates="steps")


class UserProgress(Base):
    __tablename__ = "user_progress"

    id = Column(Integer, primary_key=True, index=True)  # default user 1
    xp = Column(Integer, nullable=False, default=0)
    streak_days = Column(Integer, nullable=False, default=1)
    hearts = Column(Integer, nullable=False, default=5)  # max 5
    completed_lesson_ids_json = Column(Text, nullable=False, default="[]")  # JSON list of completed lesson IDs


class Duel(Base):
    """Cook-Off race: player vs a same-level opponent on one recipe."""

    __tablename__ = "duels"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, default=1)
    lesson_id = Column(Integer, ForeignKey("lessons.id"), nullable=False)
    country_id = Column(Integer, nullable=False, default=1)
    opponent_name = Column(String, nullable=False)
    opponent_emoji = Column(String, nullable=False)
    opponent_level = Column(Integer, nullable=False)
    # JSON list of seconds the opponent takes per step (the race schedule)
    opponent_step_seconds_json = Column(Text, nullable=False, default="[]")
    status = Column(String, nullable=False, default="active")  # active | won | lost
    player_seconds = Column(Integer, nullable=True)
    xp_awarded = Column(Integer, nullable=False, default=0)
    created_at = Column(String, nullable=False, default=lambda: datetime.utcnow().isoformat())
