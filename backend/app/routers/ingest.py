import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse

from app.ingestion import ingest_document, list_documents, delete_document
from app.config import get_settings

router = APIRouter()
settings = get_settings()


@router.post("/")
async def ingest(file: UploadFile = File(...)):
    filename = file.filename or "upload"          # guard: filename is str, not str|None
    ext = os.path.splitext(filename)[1].lower()
    if ext not in {".pdf", ".docx", ".txt", ".md", ".html"}:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Use PDF, DOCX, TXT, MD, or HTML."
        )

    os.makedirs(settings.upload_dir, exist_ok=True)
    dest = os.path.join(settings.upload_dir, filename)

    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        result = ingest_document(dest, filename)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")

    return JSONResponse(status_code=200, content={
        "message": f"'{file.filename}' ingested successfully.",
        **result
    })


@router.get("/documents")
def get_documents():
    try:
        return {"documents": list_documents()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/documents/{document_id}")
def remove_document(document_id: str):
    try:
        deleted = delete_document(document_id)
        return {"message": f"Deleted {deleted} chunks.", "document_id": document_id}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))