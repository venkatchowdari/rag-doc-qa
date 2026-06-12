from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.chain import answer_question

router = APIRouter()


class QueryRequest(BaseModel):
    question: str


@router.post("/")
def query(request: QueryRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    try:
        return answer_question(request.question)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))