import { api } from "../api";

export async function raiseComplaint(sessionId, notify) {
  if (!sessionId) return;
  const reason = window.prompt("What would you like to report?");
  if (!reason?.trim()) return;
  const details = window.prompt("Add details or a message to help the review (optional)") || "";
  let evidenceData = null;
  const send = async () => {
    try {
      const result = await api("/complaints", {
        method: "POST",
        body: JSON.stringify({ sessionId, reason: reason.trim(), details, evidenceData }),
      });
      notify?.(result.message || "Complaint sent to the admin safety team.");
    } catch (err) { notify?.(err.message); }
  };

  if (!window.confirm("Attach a screenshot? Choose OK to select an image, or Cancel to submit without one.")) {
    await send();
    return;
  }

  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 1400000) { notify?.("Please choose an image smaller than 1.4 MB."); return; }
    evidenceData = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read screenshot."));
      reader.readAsDataURL(file);
    }).catch((err) => { notify?.(err.message); return null; });
    await send();
  };
  input.click();
}
