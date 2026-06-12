# Make sure these imports are at the top of chain.py
from langchain_groq import ChatGroq
from langchain.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from app.retriever import retrieve
from app.config import get_settings
from typing import Dict, Any

settings = get_settings()

PROMPT_TEMPLATE = """You are a helpful assistant. Answer the question using ONLY the context provided below.
If the answer is not in the context, say "I don't have enough information to answer that."

Context:
{context}

Question: {question}

Answer:"""


def answer_question(question: str) -> Dict[str, Any]:
    # Step 1: retrieve relevant chunks
    chunks = retrieve(question)

    if not chunks:
        return {
            "answer":  "No relevant documents found. Please ingest a document first.",
            "sources": [],
        }

    # Step 2: build context string from top chunks
    context = "\n\n---\n\n".join(
        f"[{c['filename']} | chunk {c['chunk_index']} | score {c['score']}]\n{c['text']}"
        for c in chunks
    )

    # Step 3: build prompt and call Ollama
    prompt = PromptTemplate(
        input_variables=["context", "question"],
        template=PROMPT_TEMPLATE,
    )
    llm = ChatGroq(
    model=settings.llm_model,
    api_key=settings.groq_api_key,
    temperature=0,
    )
    chain = prompt | llm
    result = chain.invoke({"context": context, "question": question})
    answer = result.content if hasattr(result, "content") else result

    return {
        "answer":  answer.strip(),
        "sources": [
            {"filename": c["filename"], "chunk_index": c["chunk_index"], "score": c["score"]}
            for c in chunks
        ],
    }