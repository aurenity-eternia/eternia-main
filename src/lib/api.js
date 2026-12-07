import { api } from "../api"; // your existing Eternia API helper

export async function connectVoiceLive(conversationId, callbacks) {
  const { ticket, wsUrl } = await api("/user/saara/ticket", {
    method: "POST",
    body: JSON.stringify({ conversationId }),
  });

  const socket = new WebSocket(wsUrl);
  socket.binaryType = "arraybuffer";

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Saara connection timed out.")), 10000);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "authenticate", ticket }));
    };

    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error("WebSocket connection to Saara server failed."));
    };

    socket.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        callbacks.onAudio(event.data);
        return;
      }
      const msg = JSON.parse(event.data);
      if (msg.type === "session_ready") {
        clearTimeout(timer);
        resolve();
      }
      callbacks.onMessage(msg);
    };
  });

  socket.onclose = () => callbacks.onClose();

  return {
    sendAudio: async (blob, filename, pageContext) => {
      const ack = new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          socket.removeEventListener("message", handler);
          reject(new Error("Timed out waiting for audio_started"));
        }, 8000);

        const handler = (ev) => {
          if (typeof ev.data !== "string") return;
          const parsed = JSON.parse(ev.data);
          if (parsed.type === "audio_started") {
            clearTimeout(timer);
            socket.removeEventListener("message", handler);
            resolve();
          } else if (parsed.type === "error") {
            clearTimeout(timer);
            socket.removeEventListener("message", handler);
            reject(new Error(parsed.detail || "Audio upload rejected"));
          }
        };
        socket.addEventListener("message", handler);
      });

      socket.send(
        JSON.stringify({
          type: "start_audio",
          filename,
          content_type: blob.type || "audio/webm",
          page_context: pageContext ?? null,
        })
      );
      await ack;
      socket.send(await blob.arrayBuffer());
      socket.send(JSON.stringify({ type: "end_audio" }));
    },
    interrupt: () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "interrupt" }));
        return true;
      }
      return false;
    },
    close: () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "close" }));
      }
      socket.close();
    },
  };
}

export async function streamVoiceAudio() {
  throw new Error("Live WebSocket session required.");
}