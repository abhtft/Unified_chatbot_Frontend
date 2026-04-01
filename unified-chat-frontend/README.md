# Unified Chat Frontend

A ChatGPT-like frontend that supports multiple LLM providers from one UI.

## Features

- Provider switcher (Azure Foundry, OpenRouter, Local LLM)
- Model switcher per provider
- Folder + conversation sidebar
- Drag-and-drop chat organization
- Streaming response support
- Share chat by link (copied to clipboard)
- Chat params (temperature, max tokens)

## Run

```bash
npm install
npm run dev
```

## Backend API contract

The frontend expects a streaming endpoint:

`POST /api/chat`

Example body:

```json
{
  "provider": "azure | openrouter | local",
  "model": "model-name",
  "messages": [{ "role": "user", "content": "Hello" }],
  "temperature": 0.7,
  "maxTokens": 1024,
  "stream": true
}
```

If the backend is unavailable, UI automatically falls back to a mock stream for demo usage.
