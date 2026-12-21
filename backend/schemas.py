import json
from typing import List, Optional

from pydantic import BaseModel


class StepOut(BaseModel):
    id: int
    order_index: int
    step_type: str
    prompt_text: str
    options_json: Optional[str] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None
    timer_seconds: Optional[int] = None
    chef_tip: Optional[str] = None

    @property
    def options(self):
        if not self.options_json:
            return None
        try:
            return json.loads(self.options_json)
        except (json.JSONDecodeError, TypeError):
            return None


class LessonOut(BaseModel):
    id: int
    order_index: int
    title: str
    xp_reward: int
    lesson_type: str
    steps: List[StepOut] = []

    class Config:
        from_attributes = True


class UnitOut(BaseModel):
    id: int
    order_index: int
    title: str
    description: str
    lessons: List[LessonOut] = []

    class Config:
        from_attributes = True


class CountryOut(BaseModel):
    id: int
    name: str
    flag_emoji: str
    description: str
    tagline: str
    total_lessons: int = 0
    completed_lessons: int = 0
    completion_percentage: float = 0.0

    class Config:
        from_attributes = True


class CurriculumLessonOut(BaseModel):
    id: int
    order_index: int
    title: str
    xp_reward: int
    lesson_type: str
    is_completed: bool = False
    is_unlocked: bool = False
    steps: List[StepOut] = []


class CurriculumUnitOut(BaseModel):
    id: int
    order_index: int
    title: str
    description: str
    lessons: List[CurriculumLessonOut] = []


class CurriculumOut(BaseModel):
    country: CountryOut
    units: List[CurriculumUnitOut] = []


class ProgressOut(BaseModel):
    id: int
    xp: int
    streak_days: int
    hearts: int
    completed_lesson_ids: List[int] = []
    duels_played: int = 0
    duels_won: int = 0

    class Config:
        from_attributes = True


class DuelStartIn(BaseModel):
    country_id: Optional[int] = None


class DuelCompleteIn(BaseModel):
    elapsed_seconds: float
    won: bool


class DuelOut(BaseModel):
    id: int
    lesson_id: int
    country_id: int
    opponent_name: str
    opponent_emoji: str
    opponent_level: int
    opponent_step_seconds: List[float] = []
    status: str = "active"
    player_seconds: Optional[int] = None
    xp_awarded: int = 0

    class Config:
        from_attributes = True


class DuelStartOut(BaseModel):
    duel: DuelOut
    lesson: LessonOut


class DuelResultOut(BaseModel):
    duel: DuelOut
    xp_awarded: int
    progress: ProgressOut
