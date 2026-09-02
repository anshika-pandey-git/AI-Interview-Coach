from pydantic import BaseModel
from typing import List


class InterviewQuestion(BaseModel):
    question: str
    answer: str | None = None


class InterviewCreate(BaseModel):
    title: str
    questions: List[InterviewQuestion]


class InterviewUpdate(BaseModel):
    title: str | None = None
    questions: List[InterviewQuestion] | None = None