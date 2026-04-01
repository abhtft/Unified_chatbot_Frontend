import { useEffect, useMemo, useRef, useState } from "react";
import { mockStreamResponse, streamChatResponse } from "./api/chatApi";
import { initialChats, initialFolders, normalizeProvidersFromSupport, providers as defaultProviders } from "./data/initialData";
import { decodeSharedChat, encodeChatForShare } from "./utils/share";
import { renderMarkdown } from "./utils/markdownRenderer";

function getProviderLabel(providerId, providers) {
  return providers.find((item) => item.id === providerId)?.label || "Unknown";
}

/** Renders a single chat bubble with proper markdown for assistant, plain for user. */
function MessageBubble({ message }) {
  if (message.role === "assistant") {
    return (
      <div
        className="bubble md-content"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
      />
    );
  }
  return <div className="bubble">{message.content}</div>;
}

export default function App() {
  const [providers, setProviders] = useState(defaultProviders);
  const [folders, setFolders] = useState(initialFolders);
  const [chats, setChats] = useState(initialChats);
  const [selectedChatId, setSelectedChatId] = useState("chat-1");
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connected");
  const messagesRef = useRef(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  });

  useEffect(() => {
    async function loadModelSupport() {
      try {
        const response = await fetch("/api/model-support");
        if (!response.ok) return;
        const payload = await response.json();
        setProviders(normalizeProvidersFromSupport(payload));
      } catch {
        // Keep built-in defaults when backend/model-support file is unavailable.
      }
    }

    loadModelSupport();
  }, []);

  useEffect(() => {
    const hashValue = window.location.hash.replace("#share=", "");
    if (!hashValue) return;
    const shared = decodeSharedChat(hashValue);
    if (!shared) return;

    const chatId = `chat-shared-${Date.now()}`;
    setChats((prev) => ({
      ...prev,
      [chatId]: {
        id: chatId,
        title: shared.title || "Shared Chat",
        provider: shared.provider || "azure",
        model: shared.model || "gpt-4o",
        temperature: 0.7,
        maxTokens: 1024,
        messages: Array.isArray(shared.messages) ? shared.messages : []
      }
    }));
    setFolders((prev) => {
      const personal = prev.find((folder) => folder.id === "folder-personal");
      if (!personal) return prev;
      return prev.map((folder) =>
        folder.id === "folder-personal"
          ? { ...folder, chatIds: [chatId, ...folder.chatIds] }
          : folder
      );
    });
    setSelectedChatId(chatId);
    window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const selectedChat = chats[selectedChatId];
  const models = useMemo(() => {
    return providers.find((item) => item.id === selectedChat?.provider)?.models || [];
  }, [selectedChat?.provider]);

  function createChat(folderId) {
    const provider = "azure";
    const model = providers.find((item) => item.id === provider)?.models[0] || "gpt-4o";
    const id = `chat-${Date.now()}`;
    const newChat = {
      id,
      title: "New Chat",
      provider,
      model,
      temperature: 0.7,
      maxTokens: 1024,
      messages: []
    };

    setChats((prev) => ({ ...prev, [id]: newChat }));
    setFolders((prev) =>
      prev.map((folder) =>
        folder.id === folderId ? { ...folder, chatIds: [id, ...folder.chatIds] } : folder
      )
    );
    setSelectedChatId(id);
  }

  function onDropChat(targetFolderId, chatId) {
    setFolders((prev) => {
      const removed = prev.map((folder) => ({
        ...folder,
        chatIds: folder.chatIds.filter((id) => id !== chatId)
      }));
      return removed.map((folder) =>
        folder.id === targetFolderId ? { ...folder, chatIds: [...folder.chatIds, chatId] } : folder
      );
    });
  }

  function updateChatConfig(updates) {
    setChats((prev) => ({
      ...prev,
      [selectedChatId]: { ...prev[selectedChatId], ...updates }
    }));
  }

  async function sendMessage() {
    if (!input.trim() || !selectedChat || isSending) return;

    const userMessage = { id: `m-${Date.now()}`, role: "user", content: input.trim() };
    const assistantId = `m-${Date.now()}-assistant`;
    const assistantMessage = { id: assistantId, role: "assistant", content: "" };
    const requestMessages = [...selectedChat.messages, userMessage].map(({ role, content }) => ({
      role,
      content
    }));

    setInput("");
    setIsSending(true);
    setConnectionStatus("Streaming...");
    setChats((prev) => ({
      ...prev,
      [selectedChatId]: {
        ...prev[selectedChatId],
        title: prev[selectedChatId].messages.length ? prev[selectedChatId].title : userMessage.content.slice(0, 30),
        messages: [...prev[selectedChatId].messages, userMessage, assistantMessage]
      }
    }));

    const updateAssistantChunk = (chunk) => {
      setChats((prev) => {
        const chat = prev[selectedChatId];
        return {
          ...prev,
          [selectedChatId]: {
            ...chat,
            messages: chat.messages.map((message) =>
              message.id === assistantId
                ? { ...message, content: `${message.content}${chunk}` }
                : message
            )
          }
        };
      });
    };

    try {
      await streamChatResponse({
        provider: selectedChat.provider,
        model: selectedChat.model,
        messages: requestMessages,
        temperature: selectedChat.temperature,
        maxTokens: selectedChat.maxTokens,
        onChunk: updateAssistantChunk
      });
      setConnectionStatus("Connected");
    } catch {
      // If backend is not running yet, fallback keeps UI demoable.
      await mockStreamResponse({ prompt: userMessage.content, onChunk: updateAssistantChunk });
      setConnectionStatus("Backend offline (mock mode)");
    } finally {
      setIsSending(false);
    }
  }

  async function copyLastAssistantMessage() {
    const last = [...(selectedChat?.messages || [])].reverse().find((message) => message.role === "assistant");
    if (!last) return;
    await navigator.clipboard.writeText(last.content);
  }

  function shareCurrentChat() {
    if (!selectedChat) return;
    const encoded = encodeChatForShare(selectedChat);
    const url = `${window.location.origin}${window.location.pathname}#share=${encoded}`;
    navigator.clipboard.writeText(url);
    setConnectionStatus("Share link copied");
    setTimeout(() => setConnectionStatus("Connected"), 2000);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">Conversations</div>
        {folders.map((folder) => (
          <div
            key={folder.id}
            className="folder"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const chatId = event.dataTransfer.getData("text/chat-id");
              if (chatId) onDropChat(folder.id, chatId);
            }}
          >
            <div className="folder-title-row">
              <span className="folder-title">{folder.name}</span>
              <button className="ghost-button" onClick={() => createChat(folder.id)}>+ Chat</button>
            </div>
            {folder.chatIds.map((chatId) => {
              const chat = chats[chatId];
              if (!chat) return null;
              return (
                <button
                  key={chatId}
                  className={`chat-item ${selectedChatId === chatId ? "selected" : ""}`}
                  onClick={() => setSelectedChatId(chatId)}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData("text/chat-id", chatId)}
                >
                  <span>{chat.title}</span>
                  <small>{getProviderLabel(chat.provider, providers)}</small>
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      <main className="chat-layout">
        <header className="chat-header">
          <h1>Unified LLM Chat</h1>
          <div className="header-controls">
            <label>
              Provider
              <select
                value={selectedChat?.provider || "azure"}
                onChange={(event) => {
                  const provider = event.target.value;
                  const defaultModel = providers.find((item) => item.id === provider)?.models[0] || "";
                  updateChatConfig({ provider, model: defaultModel });
                }}
              >
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>{provider.label}</option>
                ))}
              </select>
            </label>
            <label>
              Model
              <select
                value={selectedChat?.model || ""}
                onChange={(event) => updateChatConfig({ model: event.target.value })}
              >
                {models.map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </label>
            <span className="status">{connectionStatus}</span>
            <button className="primary" onClick={shareCurrentChat}>Share</button>
          </div>
        </header>

        <section className="messages" ref={messagesRef}>
          {(selectedChat?.messages || []).map((message) => (
            <article key={message.id} className={`message ${message.role}`}>
              <div className="role">{message.role === "user" ? "You" : "Assistant"}</div>
              <MessageBubble message={message} />
            </article>
          ))}
        </section>

        <footer className="composer">
          <div className="composer-row">
            <label>
              Temperature
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={selectedChat?.temperature || 0.7}
                onChange={(event) => updateChatConfig({ temperature: Number(event.target.value) })}
              />
            </label>
            <label>
              Max Tokens
              <input
                type="number"
                min="128"
                max="8192"
                step="64"
                value={selectedChat?.maxTokens || 1024}
                onChange={(event) => updateChatConfig({ maxTokens: Number(event.target.value) })}
              />
            </label>
            <button className="ghost-button" onClick={copyLastAssistantMessage}>Copy Last</button>
            <button className="ghost-button" onClick={sendMessage} disabled={isSending}>Regenerate</button>
          </div>
          <div className="composer-row">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Message your model..."
              rows={3}
            />
            <button className="primary" onClick={sendMessage} disabled={isSending}>
              {isSending ? "Sending..." : "Send"}
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
