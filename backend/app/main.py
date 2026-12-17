from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.interview import router as interview_router
from app.api.ai import router as ai_router


app = FastAPI(title="AI Interview Coach API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(interview_router)
app.include_router(ai_router)


@app.get("/")
def root():
    return {
        "message": "AI Interview Coach API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }