export async function streamChatResponse({
  endpoint = "/api/chat",
  provider,
  model,
  messages,
  temperature,
  maxTokens,
  onChunk
}) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider,
      model,
      messages,
      temperature,
      maxTokens,
      stream: true
    })
  });

  if (!response.ok) {
    throw new Error(`Chat request failed: ${response.status}`);
  }

  if (!response.body) {
    throw new Error("Streaming not supported by this browser/runtime.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let done = false;

  while (!done) {
    const result = await reader.read();
    done = result.done;
    if (!done) {
      onChunk(decoder.decode(result.value, { stream: true }));
    }
  }
}

export async function mockStreamResponse({ prompt, onChunk }) {
  const text = `I received your message: "${prompt}".\n\nThis is a mock streaming response. Replace src/api/chatApi.js endpoint with your backend URL.`;
  const parts = text.split(" ");

  for (const part of parts) {
    onChunk(`${part} `);
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}
