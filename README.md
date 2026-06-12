# RAG Document Q&A

Ask questions over your own documents — PDFs, DOCX, TXT, Markdown, and HTML.

## Stack

| Layer | Tech |
|---|---|
| Backend API | FastAPI + Uvicorn |
| RAG orchestration | LangChain |
| Embeddings | Groq |
| Generation | Groq |
| Vector store | ChromaDB |
| Frontend | Next.js + Tailwind |
| Infrastructure | Docker Compose |

## Quick start

### 1. Clone and configure

```bash
git clone <your-repo>
cd rag-doc-qa
cp .env.example .env
# Open .env and paste your OPENAI_API_KEY
```

### 2. Start all services

```bash
docker compose up --build
```

This spins up three containers:

| Container | Port | What it does |
|---|---|---|
| `rag_chromadb` | 8001 | Vector store |
| `rag_backend` | 8000 | FastAPI REST API |
| `rag_frontend` | 3000 | Next.js chat UI |

### 3. Verify everything is healthy

```bash
curl http://localhost:8000/health
# → {"status":"ok","model":"gpt-4o-mini"}

curl http://localhost:8001/api/v1/heartbeat
# → {"nanosecond heartbeat": ...}
```

### 4. Open the app

Visit [http://localhost:3000](http://localhost:3000)

## API endpoints (coming soon)

| Method | Path | Description |
|---|---|---|
| `POST` | `/ingest` | Upload and index a document |
| `POST` | `/query` | Ask a question, get a grounded answer |
| `GET` | `/documents` | List all indexed documents |
| `DELETE` | `/documents/{id}` | Remove a document from the index |

## Project structure

```
rag-doc-qa/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI entry point
│   │   ├── config.py        # Settings (pydantic-settings)
│   │   ├── loader.py        # Document loaders (PDF, DOCX, TXT, HTML)
│   │   ├── ingestion.py     # Chunking + embedding + ChromaDB write
│   │   ├── retriever.py     # Semantic search
│   │   └── chain.py         # LangChain RAG chain
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── pages/index.tsx      # Upload + chat UI
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```
