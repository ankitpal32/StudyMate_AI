from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from rag import (
    ask_studymate,
    summarize_topic,
    generate_mcqs,
    generate_flashcards
)

from performance import get_all_performance
from weak_topics import analyze_performance
from study_plan import create_personalized_plan


# FastAPI app

app = FastAPI(
    title="StudyMate AI API",
    description="AI-powered learning assistant",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request models

class ChatMessage(BaseModel):
    role: str
    content: str


class AskRequest(BaseModel):
    question: str
    history: List[ChatMessage] = []


class SummaryRequest(BaseModel):
    topic: str


class MCQRequest(BaseModel):
    topic: str
    number_of_questions: int = 5


class FlashcardRequest(BaseModel):
    topic: str
    number_of_cards: int = 5


class StudyPlanRequest(BaseModel):
    days: int = 7


# Root endpoint

@app.get("/")
def root():

    return {
        "message": "StudyMate AI API is running",
        "status": "success"
    }


# Health check

@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# Ask StudyMate

@app.post("/ask")
def ask(request: AskRequest):

    history = [
        {
            "role": message.role,
            "content": message.content
        }
        for message in request.history
    ]

    result = ask_studymate(
        request.question,
        history
    )

    return result


# Summary

@app.post("/summary")
def summary(request: SummaryRequest):

    result = summarize_topic(
        request.topic
    )

    return result


# MCQ generation

@app.post("/mcqs")
def generate_quiz(request: MCQRequest):

    result = generate_mcqs(
        request.topic,
        request.number_of_questions
    )

    return result


# Flashcards

@app.post("/flashcards")
def generate_flashcards_api(
    request: FlashcardRequest
):

    result = generate_flashcards(
        request.topic,
        request.number_of_cards
    )

    return result


# Performance

@app.get("/performance")
def get_performance():

    records = get_all_performance()

    return {
        "total_attempts": len(records),
        "attempts": records
    }


# Weak topics

@app.get("/weak-topics")
def get_weak_topics():

    analysis = analyze_performance()

    return {
        "weak_topics": analysis["weak_topics"],
        "developing_topics": analysis["developing_topics"],
        "strong_topics": analysis["strong_topics"]
    }


# Personalized study plan

@app.post("/study-plan")
def study_plan(request: StudyPlanRequest):

    plan = create_personalized_plan(
        number_of_days=request.days
    )

    if plan is None:

        return {
            "status": "failed",
            "message": "Could not generate a study plan."
        }

    return {
        "status": "success",
        "plan": plan
    }