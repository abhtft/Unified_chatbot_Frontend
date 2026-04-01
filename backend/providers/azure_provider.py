from __future__ import annotations

from typing import Iterable

from openai import AzureOpenAI

from backend.config import AZURE_OPENAI_API_KEY, AZURE_OPENAI_API_VERSION, AZURE_OPENAI_ENDPOINT
from backend.schemas import ChatMessage, ChatRequest


def require_azure_config() -> None:
    if not AZURE_OPENAI_ENDPOINT or not AZURE_OPENAI_API_KEY:
        raise ValueError("Missing AZURE_OPENAI_ENDPOINT or AZURE_OPENAI_API_KEY in environment.")


def stream_azure_chat(req: ChatRequest) -> Iterable[str]:
    """
    Streams assistant tokens as plain text chunks.
    Frontend expects `text/plain` streaming, not SSE.
    """
    require_azure_config()

    client = AzureOpenAI(
        api_version=AZURE_OPENAI_API_VERSION,
        azure_endpoint=AZURE_OPENAI_ENDPOINT,
        api_key=AZURE_OPENAI_API_KEY,
    )

    messages = [{"role": m.role, "content": m.content} for m in req.messages]

    stream = client.chat.completions.create(
        model=req.model,  # Treat req.model as deployment name (per your instruction).
        messages=messages,
        temperature=req.temperature,
        max_completion_tokens=req.maxTokens,
        stream=True,
    )

    for event in stream:
        # Some stream events can arrive without choices (e.g. metadata events).
        choices = getattr(event, "choices", None) or []
        if not choices:
            continue

        delta = getattr(choices[0], "delta", None)
        if not delta:
            continue

        content = getattr(delta, "content", None)
        if content:
            yield content

