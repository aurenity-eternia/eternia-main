import { io } from "socket.io-client";
import { api, SOCKET_BASE_URL } from "../api";

export async function createWebRTCSession({
  roomId,
  user,
  role,
  wantVideo,
  onLocalStream,
  onRemoteStream,
  onFlagged,
  onError,
}) {
  const iceConfiguration = await api("/rtc/ice-servers");
  if (!iceConfiguration.turnConfigured && import.meta.env.PROD) {
    throw new Error(
      "TURN is not configured on the backend. Cross-network calls require TURN_URLS and TURN_SHARED_SECRET."
    );
  }

  let localStream;
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: wantVideo,
    });
  } catch (err) {
    if (wantVideo) {
      // Fallback to audio-only when testing two tabs on the same laptop or camera is busy
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      onError?.("Camera is busy in another window — connected with audio only.");
    } else {
      throw err;
    }
  }

  onLocalStream?.(localStream);

  const pc = new RTCPeerConnection({
    iceServers: iceConfiguration.iceServers,
  });

  pc.oniceconnectionstatechange = () => {
    if (pc.iceConnectionState === "failed") {
      onError?.("Could not connect to the other participant. Check the TURN server and firewall configuration.");
    }
  };

  localStream.getTracks().forEach((track) => {
    pc.addTrack(track, localStream);
  });

  const remoteMediaStream = new MediaStream();
  pc.ontrack = (event) => {
    if (event.streams && event.streams[0]) {
      event.streams[0].getTracks().forEach((t) => {
        if (!remoteMediaStream.getTracks().some((existing) => existing.id === t.id)) {
          remoteMediaStream.addTrack(t);
        }
      });
    } else if (event.track) {
      remoteMediaStream.addTrack(event.track);
    }
    onRemoteStream?.(new MediaStream(remoteMediaStream.getTracks()));
  };

  const pendingCandidates = [];
  let remoteDescSet = false;

  async function flushPendingCandidates() {
    while (pendingCandidates.length > 0) {
      const candidate = pendingCandidates.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.warn("ICE candidate flush error:", e);
      }
    }
  }

  const socket = io(SOCKET_BASE_URL, { transports: ["websocket", "polling"] });

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit("webrtc-ice-candidate", {
        roomId: String(roomId),
        candidate: event.candidate,
      });
    }
  };

  socket.on("connect", () => {
    socket.emit("join-room", {
      roomId: String(roomId),
      userId: user.id,
      username: user.username,
      anonymous: false,
      role,
    });
  });

  if (onFlagged) {
    socket.on("content-flagged", onFlagged);
  }

  socket.on("peer-joined", async () => {
    try {
      if (pc.signalingState !== "stable") return;
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: wantVideo,
      });
      await pc.setLocalDescription(offer);
      socket.emit("webrtc-offer", { roomId: String(roomId), offer });
    } catch (e) {
      console.error("Failed to create offer:", e);
    }
  });

  socket.on("webrtc-offer", async ({ offer }) => {
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      remoteDescSet = true;
      await flushPendingCandidates();

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc-answer", { roomId: String(roomId), answer });
    } catch (e) {
      console.error("Failed to handle offer:", e);
    }
  });

  socket.on("webrtc-answer", async ({ answer }) => {
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      remoteDescSet = true;
      await flushPendingCandidates();
    } catch (e) {
      console.error("Failed to handle answer:", e);
    }
  });

  socket.on("webrtc-ice-candidate", async ({ candidate }) => {
    if (!candidate) return;
    if (!remoteDescSet) {
      pendingCandidates.push(candidate);
      return;
    }
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (e) {
      console.warn("Failed to add ICE candidate:", e);
    }
  });

  return {
    pc,
    socket,
    localStream,
    cleanup() {
      localStream.getTracks().forEach((t) => t.stop());
      pc.close();
      socket.disconnect();
    },
  };
}