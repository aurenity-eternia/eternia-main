import { api } from "../api";

export async function cancelUserSession(sessionId, { notify, onCancelled } = {}) {
  if (!window.confirm("Cancel this session? The refund will be calculated using the current policy and sent to admin for review.")) {
    return false;
  }
  try {
    const result = await api(`/user/sessions/${sessionId}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: "Cancelled by user" }),
    });
    if (notify) notify(result.message || "Session cancelled and refund request submitted.");
    if (onCancelled) await onCancelled();
    return true;
  } catch (err) {
    if (notify) notify(err.message || "Could not cancel session.");
    return false;
  }
}
