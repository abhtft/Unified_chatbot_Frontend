from __future__ import annotations

from typing import Iterable

from openai import OpenAI

from backend.config import OPENROUTER_API_KEY
from backend.schemas import ChatRequest


def stream_openrouter_chat(req: ChatRequest) -> Iterable[str]:
    """
    Streams assistant tokens as plain text chunks.
    Frontend expects `text/plain` streaming, not SSE.
    """
    if not OPENROUTER_API_KEY:
        raise ValueError("Missing OPENROUTER_API_KEY in environment.")

    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=OPENROUTER_API_KEY,
    )

    messages = [{"role": m.role, "content": m.content} for m in req.messages]

    stream = client.chat.completions.create(
        model=req.model,
        messages=messages,
        temperature=req.temperature,
        max_tokens=req.maxTokens,
        stream=True,
    )

    for event in stream:
        # Keep parser resilient to non-token events that may have empty choices.
        choices = getattr(event, "choices", None) or []
        if not choices:
            continue

        delta = getattr(choices[0], "delta", None)
        if not delta:
            continue

        content = getattr(delta, "content", None)
        if content:
            yield content

