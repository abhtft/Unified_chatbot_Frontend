FROM python:3.11-slim

WORKDIR /app

# Keep Python fast and container-friendly.
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install Python dependencies first for better layer caching.
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

# Copy only required app files.
COPY backend /app/backend
COPY model_support.json /app/model_support.json

EXPOSE 8000

# Keep one worker for lower memory and predictable cost.
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
