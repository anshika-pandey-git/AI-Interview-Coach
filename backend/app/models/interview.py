from pydantic import BaseModel
from typing import List


class InterviewQuestion(BaseModel):
    question: str
    answer: str | None = None


class Interview(BaseModel):
    user_id: str
    title: str
    questions: List[InterviewQuestion] = []