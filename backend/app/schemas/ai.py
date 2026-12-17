from pydantic import BaseModel, Field


class GenerateQuestionsRequest(BaseModel):
    topic: str = Field(..., min_length=2)
    difficulty: str = Field(..., min_length=3)
    number_of_questions: int = Field(..., ge=1, le=10)


class EvaluateAnswerRequest(BaseModel):
    question: str = Field(..., min_length=2)
    answer: str = Field(..., min_length=1)