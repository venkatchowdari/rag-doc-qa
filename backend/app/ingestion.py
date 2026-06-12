import os
import uuid
import fitz
import docx2txt
from bs4 import BeautifulSoup
from pathlib import Path
from typing import List, Dict, Any

import chromadb
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import FastEmbedEmbeddings

from app.config import get_settings

settings = get_settings()

SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md", ".html"}


# ── 1. LOADERS ───────────────────────────────────────────

def load_document(file_path: str) -> str:
    path = Path(file_path)
    ext = path.suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"Unsupported file type '{ext}'.")
    if ext == ".pdf":
        return _load_pdf(file_path)
    elif ext == ".docx":
        return _load_docx(file_path)
    elif ext in {".txt", ".md"}:
        return _load_text(file_path)
    elif ext == ".html":
        return _load_html(file_path)
    return ""

def _load_pdf(path: str) -> str:
    doc = fitz.open(path)
    pages = [page.get_text("text") for page in doc if page.get_text("text").strip()]
    doc.close()
    return "\n\n".join(pages)

def _load_docx(path: str) -> str:
    return docx2txt.process(path)

def _load_text(path: str) -> str:
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def _load_html(path: str) -> str:
    with open(path, "r", encoding="utf-8") as f:
        soup = BeautifulSoup(f.read(), "lxml")
        for tag in soup(["script", "style", "nav", "footer"]):
            tag.decompose()
        return soup.get_text(separator="\n", strip=True)


# ── 2. SPLITTER ──────────────────────────────────────────

def split_text(text: str) -> List[str]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        length_function=len,
        separators=["\n\n", "\n", " ", ""],
    )
    return [c for c in splitter.split_text(text) if len(c.strip()) > 50]


# ── 3. EMBEDDINGS ────────────────────────────────────────

def get_embeddings_model() -> FastEmbedEmbeddings:
    return FastEmbedEmbeddings(model_name=settings.embedding_model)


# ── 4. CHROMADB ──────────────────────────────────────────

def get_chroma_collection():
    client = chromadb.HttpClient(host=settings.chroma_host, port=settings.chroma_port)
    return client.get_or_create_collection(
        name=settings.chroma_collection,
        metadata={"hnsw:space": "cosine"},
    )


# ── 5. INGEST ────────────────────────────────────────────

def ingest_document(file_path: str, filename: str) -> Dict[str, Any]:
    print(f"[ingest] Loading '{filename}'...")
    raw_text = load_document(file_path)
    if not raw_text.strip():
        raise ValueError(f"No readable text in '{filename}'.")

    print(f"[ingest] Splitting...")
    chunks = split_text(raw_text)
    print(f"[ingest] {len(chunks)} chunks created.")

    print(f"[ingest] Embedding via sentence-transformers ({settings.embedding_model})...")
    vectors = get_embeddings_model().embed_documents(chunks)

    print(f"[ingest] Writing to ChromaDB...")
    collection = get_chroma_collection()
    document_id = str(uuid.uuid4())

    collection.add(
        ids=[f"{document_id}_{i}" for i in range(len(chunks))],
        embeddings=vectors,
        documents=chunks,
        metadatas=[{
            "document_id": document_id,
            "filename": filename,
            "chunk_index": i,
            "total_chunks": len(chunks),
        } for i in range(len(chunks))],
    )
    print(f"[ingest] Done. document_id={document_id}")
    return {"document_id": document_id, "filename": filename,
            "chunk_count": len(chunks), "char_count": len(raw_text)}


# ── 6. LIST & DELETE ─────────────────────────────────────

def list_documents() -> List[Dict[str, Any]]:
    results = get_chroma_collection().get(include=["metadatas"])
    seen: Dict[str, Dict] = {}
    for meta in results["metadatas"]:
        doc_id = meta["document_id"]
        if doc_id not in seen:
            seen[doc_id] = {"document_id": doc_id, "filename": meta["filename"],
                            "total_chunks": meta["total_chunks"]}
    return list(seen.values())

def delete_document(document_id: str) -> int:
    collection = get_chroma_collection()
    results = collection.get(where={"document_id": document_id}, include=["metadatas"])
    if not results["ids"]:
        raise ValueError(f"No document found with id '{document_id}'")
    collection.delete(ids=results["ids"])
    return len(results["ids"])