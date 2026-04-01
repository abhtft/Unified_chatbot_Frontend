export function encodeChatForShare(chat) {
  const payload = {
    title: chat.title,
    provider: chat.provider,
    model: chat.model,
    messages: chat.messages
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function decodeSharedChat(value) {
  try {
    const json = decodeURIComponent(escape(atob(value)));
    return JSON.parse(json);
  } catch {
    return null;
  }
}
