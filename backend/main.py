from __future__ import annotations

import json
from pathlib import Path

from fastapi import FastAPI
from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.responses import StreamingResponse

from backend.providers.azure_provider import stream_azure_chat
from backend.providers.local_disabled_provider import stream_local_dummy
from backend.providers.openrouter_provider import stream_openrouter_chat
from backend.schemas import ChatRequest


app = FastAPI(title="Unified LLM API")
PROJECT_ROOT = Path(__file__).resolve().parents[1]
MODEL_SUPPORT_FILE = PROJECT_ROOT / "model_support.json"

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/chat")
def chat(req: ChatRequest):
    # Frontend typically sends `stream: true`, but Postman/manual clients
    # often need a regular JSON response for easier inspection.
    if req.provider == "azure":
        generator = stream_azure_chat(req)
    elif req.provider == "openrouter":
        generator = stream_openrouter_chat(req)
    elif req.provider == "local":
        generator = stream_local_dummy(req)
    else:
        # pydantic should prevent this, but keep it explicit.
        raise ValueError(f"Unknown provider: {req.provider}")

    if not req.stream:
        full_text = "".join(generator)
        return JSONResponse(
            content={
                "provider": req.provider,
                "model": req.model,
                "content": full_text,
            }
        )

    return StreamingResponse(generator, media_type="text/plain; charset=utf-8")


@app.get("/api/model-support")
def get_model_support():
    if not MODEL_SUPPORT_FILE.exists():
        raise HTTPException(status_code=404, detail="model_support.json not found")

    try:
        payload = json.loads(MODEL_SUPPORT_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=500, detail=f"model_support.json invalid JSON: {exc.msg}") from exc

    return JSONResponse(content=payload)

