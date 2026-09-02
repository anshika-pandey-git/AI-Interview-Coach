from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.interview import router as interview_router

app = FastAPI(title="AI Interview Coach API")

app.include_router(auth_router)
app.include_router(interview_router)


@app.get("/")
def root():
    return {"message": "AI Interview Coach API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}