from typing import List, Dict, Any
import chromadb
from langchain_community.embeddings import FastEmbedEmbeddings
from app.config import get_settings

settings = get_settings()


def get_chroma_collection():
    client = chromadb.HttpClient(host=settings.chroma_host, port=settings.chroma_port)
    return client.get_or_create_collection(
        name=settings.chroma_collection,
        metadata={"hnsw:space": "cosine"},
    )


def retrieve(question: str) -> List[Dict[str, Any]]:
    embedder = FastEmbedEmbeddings(model_name=settings.embedding_model)
    query_vector = embedder.embed_query(question)

    results = get_chroma_collection().query(
        query_embeddings=[query_vector],
        n_results=settings.top_k,
        include=["documents", "metadatas", "distances"],
    )

    return [
        {
            "text":        doc,
            "filename":    meta["filename"],
            "chunk_index": meta["chunk_index"],
            "score":       round(1 - dist, 4),
        }
        for doc, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        )
    ]