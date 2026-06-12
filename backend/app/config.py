from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # ── Groq ────────────────────────────────────────────────
    groq_api_key: str
    llm_model: str = "llama-3.1-8b-instant"

    # ── Embeddings (local sentence-transformers) ─────────────
    embedding_model: str = "BAAI/bge-small-en-v1.5"

    # ── ChromaDB ────────────────────────────────────────────
    chroma_host: str = "chromadb"
    chroma_port: int = 8000
    chroma_collection: str = "documents"

    # ── Chunking ────────────────────────────────────────────
    chunk_size: int = 512
    chunk_overlap: int = 64

    # ── Retrieval ───────────────────────────────────────────
    top_k: int = 5

    # ── Upload ──────────────────────────────────────────────
    upload_dir: str = "/app/uploads"
    max_upload_mb: int = 50

    @property
    def chroma_url(self) -> str:
        return f"http://{self.chroma_host}:{self.chroma_port}"


@lru_cache
def get_settings() -> Settings:
    return Settings()