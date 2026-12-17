from fastapi import APIRouter, Depends

from app.core.ai import (
    generate_interview_questions,
    evaluate_answer
)
from app.core.security import get_current_user
from app.database.database import interviews_collection
from app.schemas.ai import (
    GenerateQuestionsRequest,
    EvaluateAnswerRequest
)


router = APIRouter(
    prefix="/ai",
    tags=["AI"]
)


@router.post("/generate-questions")
def generate_questions(
    request: GenerateQuestionsRequest,
    current_user=Depends(get_current_user)
):
    questions = generate_interview_questions(
        topic=request.topic,
        difficulty=request.difficulty,
        number_of_questions=request.number_of_questions
    )

    interview_data = {
        "user_id": str(current_user["_id"]),
        "title": f"{request.topic} Interview",
        "difficulty": request.difficulty,
        "status": "in_progress",
        "completed_at": None,
        "questions": [
            {
                "question": question,
                "answer": None,
                "evaluation": None
            }
            for question in questions
        ]
    }

    result = interviews_collection.insert_one(interview_data)

    return {
        "message": "Interview generated and saved successfully",
        "interview_id": str(result.inserted_id),
        "topic": request.topic,
        "difficulty": request.difficulty,
        "number_of_questions": len(questions),
        "questions": questions
    }


@router.post("/evaluate-answer")
def evaluate_interview_answer(
    request: EvaluateAnswerRequest,
    current_user=Depends(get_current_user)
):
    evaluation = evaluate_answer(
        question=request.question,
        answer=request.answer
    )

    return {
        "question": request.question,
        "answer": request.answer,
        "evaluation": evaluation
    }