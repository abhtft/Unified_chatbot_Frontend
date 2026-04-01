export const providers = [
  { id: "azure", label: "Azure Foundry", models: ["gpt-4o", "gpt-4.1"] },
  { id: "openrouter", label: "OpenRouter", models: ["mistralai/mistral-large", "meta-llama/llama-3.1-70b-instruct"] },
  { id: "local", label: "Local LLM", models: ["llama3.2", "qwen2.5"] }
];

const nameToProviderId = {
  azure: "azure",
  "azure foundry": "azure",
  openrouter: "openrouter",
  "local llm": "local",
  local: "local"
};

export function normalizeProvidersFromSupport(payload) {
  if (!payload || !Array.isArray(payload.providers)) return providers;

  const normalized = payload.providers
    .map((provider) => {
      const label = String(provider?.name || "").trim();
      const providerId = nameToProviderId[label.toLowerCase()];
      const models = Array.isArray(provider?.models)
        ? provider.models
            .map((model) => String(model?.name || "").trim())
            .filter(Boolean)
        : [];

      if (!providerId || !label || models.length === 0) return null;
      return { id: providerId, label, models };
    })
    .filter(Boolean);

  return normalized.length ? normalized : providers;
}

export const initialFolders = [
  {
    id: "folder-work",
    name: "Work",
    chatIds: ["chat-1", "chat-2"]
  },
  {
    id: "folder-personal",
    name: "Personal",
    chatIds: ["chat-3"]
  }
];

export const initialChats = {
  "chat-1": {
    id: "chat-1",
    title: "API Design Ideas",
    provider: "azure",
    model: "gpt-4o",
    temperature: 0.7,
    maxTokens: 1024,
    messages: [
      { id: "m-1", role: "assistant", content: "Welcome! Ask me anything about your architecture." }
    ]
  },
  "chat-2": {
    id: "chat-2",
    title: "Sprint Tasks",
    provider: "openrouter",
    model: "mistralai/mistral-large",
    temperature: 0.6,
    maxTokens: 1200,
    messages: []
  },
  "chat-3": {
    id: "chat-3",
    title: "Ideas",
    provider: "local",
    model: "llama3.2",
    temperature: 0.8,
    maxTokens: 900,
    messages: []
  }
};
