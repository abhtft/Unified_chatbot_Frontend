from __future__ import annotations

import time
from typing import Iterable

from backend.schemas import ChatRequest


def stream_local_dummy(req: ChatRequest) -> Iterable[str]:
    """
    Local is disabled for now.
    We still stream a dummy response so the frontend streaming works.
    """
    content = (
        "Local provider is temporarily disabled (work in progress).\n\n"
        "This is a dummy streaming response.\n"
        f"You asked: {req.messages[-1].content if req.messages else ''}\n\n"
        "Please switch to Azure Foundry or OpenRouter."
    )

    # Yield in small chunks so the UI feels like streaming.
    chunk_size = 12
    for i in range(0, len(content), chunk_size):
        yield content[i : i + chunk_size]
        time.sleep(0.03)

