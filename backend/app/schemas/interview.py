
from pydantic import BaseModel, Field
from typing import List, Literal


Difficulty = Literal["easy", "medium", "hard"]


class InterviewQuestion(BaseModel):
    question: str = Field(min_length=1, max_length=5000)
    answer: str | None = Field(default=None, max_length=20000)


class InterviewCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    questions: List[InterviewQuestion] = Field(
        default_factory=list, max_length=50
    )
    topic: str = Field(default="Software Engineering", max_length=200)
    difficulty: Difficulty = "medium"
    adaptive: bool = False


class InterviewUpdate(BaseModel):
    title: str | None = Field(
        default=None, min_length=1, max_length=200
    )
    questions: List[InterviewQuestion] | None = Field(
        default=None, max_length=50
    )


class AnswerSubmit(BaseModel):
    question_index: int = Field(ge=0)
    answer: str = Field(min_length=1, max_length=20000)


class InterviewGenerate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    topic: str = Field(min_length=1, max_length=200)
    difficulty: Difficulty = "medium"
    number_of_questions: int = Field(default=5, ge=1, le=10)
    adaptive: bool = True
    resume_text: str | None = Field(
        default=None, max_length=20000
    )
