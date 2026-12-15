import { api } from "../../api";

export async function ensureSaaraConversation() {
  return api("/user/saara/conversation", {
    method: "POST",
    body: JSON.stringify({ title: "Mizu voice chat" }),
  });
}

export async function getDailyVoiceUsage() {
  return api("/user/saara/daily-usage");
}

export async function getMemoryConsent() {
  return api("/user/saara/memory-consent");
}

export async function updateMemoryConsent(granted) {
  return api("/user/saara/memory-consent", {
    method: "POST",
    body: JSON.stringify({ granted: Boolean(granted) }),
  });
}

export async function createVoiceSessionTicket(conversationId) {
  return api("/user/saara/ticket", {
    method: "POST",
    body: JSON.stringify({ conversationId }),
  });
}