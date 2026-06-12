FROM python:3.11-slim

WORKDIR /app

# System deps for PyMuPDF and lxml
RUN apt-get update && apt-get install -y --no-install-recommends \
    libmupdf-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps first (Docker layer cache — only re-runs if requirements change)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy app source
COPY . .

# Create uploads directory
RUN mkdir -p /app/uploads

# Run with hot-reload in dev (volume mount keeps code in sync)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
