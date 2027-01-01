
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
  onPeerLeft,
}) {
  const iceConfiguration = await api("/rtc/ice-servers");

  console.log("ICE configuration:", {
    turnConfigured: iceConfiguration.turnConfigured,
    servers: iceConfiguration.iceServers.map((server) => server.urls),
  });

  let localStream;

  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: wantVideo
        ? { facingMode: "user" }
        : false,
    });
  } catch (err) {
    if (!wantVideo) throw err;

    console.warn("Video unavailable; trying audio only:", err);

    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      onError?.("Camera unavailable. Connected with audio only.");
    } catch (audioError) {
      throw audioError;
    }
  }

  onLocalStream?.(localStream);

  const pc = new RTCPeerConnection({
    iceServers: iceConfiguration.iceServers,
    iceCandidatePoolSize: 10,
  });

  localStream.getTracks().forEach((track) => {
    pc.addTrack(track, localStream);
  });

  const remoteMediaStream = new MediaStream();

  pc.ontrack = (event) => {
    const incomingStream = event.streams?.[0];

    if (incomingStream) {
      incomingStream.getTracks().forEach((track) => {
        if (
          !remoteMediaStream
            .getTracks()
            .some((existing) => existing.id === track.id)
        ) {
          remoteMediaStream.addTrack(track);
        }
      });
    } else if (
      event.track &&
      !remoteMediaStream
        .getTracks()
        .some((existing) => existing.id === event.track.id)
    ) {
      remoteMediaStream.addTrack(event.track);
    }

    onRemoteStream?.(remoteMediaStream);
  };

  pc.oniceconnectionstatechange = () => {
    console.log("ICE connection:", pc.iceConnectionState);

    if (pc.iceConnectionState === "connected" ||
        pc.iceConnectionState === "completed") {
      console.log("WebRTC media connection established.");
    }

    if (pc.iceConnectionState === "failed") {
      onError?.(
        "Direct connection failed. This network may require a TURN relay."
      );
    }

    if (pc.iceConnectionState === "disconnected") {
      console.warn("WebRTC connection temporarily disconnected.");
    }
  };

  pc.onconnectionstatechange = () => {
    console.log("Peer connection:", pc.connectionState);
  };

  pc.onicegatheringstatechange = () => {
    console.log("ICE gathering:", pc.iceGatheringState);
  };

  const pendingCandidates = [];
  let remoteDescSet = false;

  async function flushPendingCandidates() {
    while (pendingCandidates.length > 0) {
      const candidate = pendingCandidates.shift();

      try {
        await pc.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.warn("ICE candidate error:", error);
      }
    }
  }

  const socket = io(SOCKET_BASE_URL, {
    transports: ["websocket", "polling"],
    reconnection: true,
  });

  if (onPeerLeft) socket.on("peer-left", onPeerLeft);

  socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error);
    onError?.("Could not connect to the call server.");
  });

  socket.on("disconnect", (reason) => {
    console.warn("Socket disconnected:", reason);
  });

  pc.onicecandidate = (event) => {
    if (event.candidate && socket.connected) {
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

      const offer = await pc.createOffer();

      await pc.setLocalDescription(offer);

      socket.emit("webrtc-offer", {
        roomId: String(roomId),
        offer: pc.localDescription,
      });
    } catch (error) {
      console.error("Offer creation failed:", error);
    }
  });

  socket.on("webrtc-offer", async ({ offer }) => {
    try {
      if (pc.signalingState !== "stable") {
        console.warn("Ignoring offer: peer connection is not stable.");
        return;
      }

      await pc.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      remoteDescSet = true;
      await flushPendingCandidates();

      const answer = await pc.createAnswer();

      await pc.setLocalDescription(answer);

      socket.emit("webrtc-answer", {
        roomId: String(roomId),
        answer: pc.localDescription,
      });
    } catch (error) {
      console.error("Offer handling failed:", error);
    }
  });

  socket.on("webrtc-answer", async ({ answer }) => {
    try {
      await pc.setRemoteDescription(
        new RTCSessionDescription(answer)
      );

      remoteDescSet = true;
      await flushPendingCandidates();
    } catch (error) {
      console.error("Answer handling failed:", error);
    }
  });

  socket.on("webrtc-ice-candidate", async ({ candidate }) => {
    if (!candidate) return;

    if (!remoteDescSet) {
      pendingCandidates.push(candidate);
      return;
    }

    try {
      await pc.addIceCandidate(
        new RTCIceCandidate(candidate)
      );
    } catch (error) {
      console.warn("ICE candidate addition failed:", error);
    }
  });

  return {
    pc,
    socket,
    localStream,

    cleanup() {
      localStream.getTracks().forEach((track) => track.stop());
      pc.close();
      socket.emit("leave-room", { roomId: String(roomId) });
      socket.disconnect();
    },
  };
}
