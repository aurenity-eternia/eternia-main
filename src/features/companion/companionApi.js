const SAARA_API_BASE = (
  import.meta.env.VITE_SAARA_API_BASE_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

const SAARA_APP_KEY =
  import.meta.env.VITE_SAARA_APP_KEY || "eternia-saara-client-key";

function buildHeaders(eterniaUser) {
  if (!eterniaUser?.id) {
    throw new Error("Eternia user profile is not loaded yet.");
  }

  return {
    "Content-Type": "application/json",
    "X-Saara-App-Key": SAARA_APP_KEY,
    "X-Eternia-Profile-Id": String(eterniaUser.id),
    "X-Eternia-Username": eterniaUser.username || eterniaUser.public_id || "Eternia User",
  };
}

async function saaraFetch(path, eterniaUser, options = {}) {
  const res = await fetch(`${SAARA_API_BASE}${path}`, {
    ...options,
    headers: {
      ...buildHeaders(eterniaUser),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || data.message || `Saara API error (${res.status})`);
  }
  return data;
}

export async function ensureSaaraConversation(eterniaUser) {
  const list = await saaraFetch("/conversations", eterniaUser, { method: "GET" });
  const items = Array.isArray(list) ? list : list.conversations || [];
  if (items.length > 0) return items[0];

  return saaraFetch("/conversations", eterniaUser, {
    method: "POST",
    body: JSON.stringify({ title: "Saara voice chat" }),
  });
}

export async function getDailyVoiceUsage(eterniaUser) {
  return saaraFetch("/voice/daily-usage", eterniaUser, { method: "GET" });
}

export async function getMemoryConsent(eterniaUser) {
  return saaraFetch("/memories/consent", eterniaUser, { method: "GET" });
}

export async function updateMemoryConsent(eterniaUser, granted) {
  return saaraFetch("/memories/consent", eterniaUser, {
    method: "POST",
    body: JSON.stringify({ granted: Boolean(granted) }),
  });
}

export async function createVoiceSessionTicket(eterniaUser, conversationId) {
  const data = await saaraFetch("/voice/session-ticket", eterniaUser, {
    method: "POST",
    body: JSON.stringify({ conversation_id: conversationId }),
  });

  const wsUrlObj = new URL(SAARA_API_BASE);
  wsUrlObj.protocol = wsUrlObj.protocol === "https:" ? "wss:" : "ws:";
  wsUrlObj.pathname = `${wsUrlObj.pathname}/voice/live`;

  return {
    ticket: data.ticket,
    wsUrl: wsUrlObj.toString(),
  };
}