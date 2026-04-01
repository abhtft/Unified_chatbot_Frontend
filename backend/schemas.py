from typing import Literal, Optional

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    provider: Literal["azure", "openrouter", "local"]
    model: str
    messages: list[ChatMessage]
    temperature: Optional[float] = 0.7
    maxTokens: Optional[int] = Field(default=1024, ge=1)
    stream: bool = True


class ChatResponseError(BaseModel):
    error: str

