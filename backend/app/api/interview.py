from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database.database import interviews_collection
from app.core.security import get_current_user
from app.schemas.interview import InterviewCreate, InterviewUpdate


router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.post("/")
def create_interview(
    interview: InterviewCreate,
    current_user=Depends(get_current_user)
):
    interview_data = {
        "user_id": str(current_user["_id"]),
        "title": interview.title,
        "questions": [
            {
                "question": q.question,
                "answer": q.answer
            }
            for q in interview.questions
        ]
    }

    result = interviews_collection.insert_one(interview_data)

    return {
        "message": "Interview created successfully",
        "interview_id": str(result.inserted_id)
    }


@router.get("/")
def get_interviews(
    current_user=Depends(get_current_user)
):
    interviews = list(
        interviews_collection.find({
            "user_id": str(current_user["_id"])
        })
    )

    for interview in interviews:
        interview["_id"] = str(interview["_id"])

    return interviews


@router.get("/{interview_id}")
def get_interview(
    interview_id: str,
    current_user=Depends(get_current_user)
):
    interview = interviews_collection.find_one({
        "_id": ObjectId(interview_id),
        "user_id": str(current_user["_id"])
    })

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    interview["_id"] = str(interview["_id"])

    return interview


@router.put("/{interview_id}")
def update_interview(
    interview_id: str,
    interview: InterviewUpdate,
    current_user=Depends(get_current_user)
):
    update_data = {}

    if interview.title is not None:
        update_data["title"] = interview.title

    if interview.questions is not None:
        update_data["questions"] = [
            {
                "question": q.question,
                "answer": q.answer
            }
            for q in interview.questions
        ]

    result = interviews_collection.update_one(
        {
            "_id": ObjectId(interview_id),
            "user_id": str(current_user["_id"])
        },
        {
            "$set": update_data
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    return {
        "message": "Interview updated successfully"
    }


@router.delete("/{interview_id}")
def delete_interview(
    interview_id: str,
    current_user=Depends(get_current_user)
):
    result = interviews_collection.delete_one({
        "_id": ObjectId(interview_id),
        "user_id": str(current_user["_id"])
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    return {
        "message": "Interview deleted successfully"
    }