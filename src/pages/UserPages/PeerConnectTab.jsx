import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api, SOCKET_BASE_URL } from "../../api";
import { payForService } from "../../utils/servicePayment";
import { cancelUserSession } from "../../utils/cancelSession";

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
  "linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)",
  "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
  "linear-gradient(135deg, #7c3aed 0%, #4c1d95 100%)",
];

const ICEBREAKERS = [
  "Hey! Just needed someone to talk to 👋",
  "Feeling a bit overwhelmed lately",
  "Have a few minutes to chat?",
];

const ALLOWED_PEER_ROLES = new Set(["PEER_TO_PEER", "PEER"]);

function isTrainedPeerAccount(account, currentUserId) {
  if (!account || account.id === currentUserId) return false;
  const role = String(account.role || "").trim().toUpperCase();
  return ALLOWED_PEER_ROLES.has(role);
}

export default function PeerConnectTab({
  user,
  peers = [],
  sessions = [],
  balance = 0,
  pricing,
  onRefresh,
  notify,
}) {
  const [search, setSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState(null);
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [freeUsed, setFreeUsed] = useState(0);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [cancellingSession, setCancellingSession] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  const unlockCost = pricing?.price ?? pricing?.price_eternian ?? 5;
  const isIndividual = String(user?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  // Strictly include ONLY PEER_TO_PEER / PEER accounts (never USER, ADMIN, MENTOR, BLACKBOX, or SPOC)
  const allMembers = React.useMemo(() => {
    const map = new Map();
    (peers || []).forEach((p) => {
      if (isTrainedPeerAccount(p, user?.id)) {
        map.set(p.id, p);
      }
    });
    (sessions || [])
      .filter((s) => String(s.session_type || "").toUpperCase() === "PEER")
      .forEach((s) => {
        const provider = s.provider;
        if (
          provider &&
          isTrainedPeerAccount(provider, user?.id) &&
          !map.has(provider.id)
        ) {
          map.set(provider.id, provider);
        }
      });
    return Array.from(map.values());
  }, [peers, sessions, user?.id]);

  // Open chat with a verified PEER_TO_PEER supporter
  async function openMemberChat(member = null) {
    if (!user?.id) return;
    if (member && !isTrainedPeerAccount(member, user.id)) {
      if (notify) notify("Peer chat is only available with trained Peer Supporters.");
      return;
    }

    if (member) setSelectedMember(member);
    setLoadingChat(true);

    try {
      const res = await api("/user/peer/chat", {
        method: "POST",
        body: JSON.stringify(member ? { peerId: member.id } : {}),
      });

      const activeSess = res.session;
      setSession(activeSess);
      setFreeUsed(activeSess?.free_messages_used || 0);

      const activePaid =
        activeSess?.is_paid_unlocked &&
        (!activeSess?.paid_until || new Date(activeSess.paid_until) > new Date());
      setIsUnlocked(Boolean(activePaid));
      setShowPaywall(!activePaid && (activeSess?.free_messages_used || 0) >= 5);

      if (!member && activeSess?.provider && isTrainedPeerAccount(activeSess.provider, user.id)) {
        setSelectedMember(activeSess.provider);
      }

      setMessages(
        (res.messages || []).map((m) => ({
          ...m,
          sender_name: m.sender?.username || "Peer Supporter",
        }))
      );
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoadingChat(false);
    }
  }

  // Initial load: wait until `user?.id` is ready and open first verified peer if available
  useEffect(() => {
    if (!user?.id) return;
    if (allMembers.length > 0 && !selectedMember) {
      openMemberChat(allMembers[0]);
    }
  }, [allMembers.length, user?.id]);

  // Connect Socket.IO whenever session.id and user.id are ready
  useEffect(() => {
    if (!session?.id || !user?.id) return;

    const activeSocket = io(SOCKET_BASE_URL);
    socketRef.current = activeSocket;

    activeSocket.emit("join-room", {
      roomId: session.id,
      userId: user.id,
      username: user.username,
      anonymous: false,
    });

    activeSocket.on("receive-chat", (msg) => {
      setMessages((prev) => {
        if (msg.id && prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      if (typeof msg.free_messages_used === "number") {
        setFreeUsed(msg.free_messages_used);
      }
    });

    activeSocket.on("chat-paywall", (data) => {
      setShowPaywall(true);
      if (notify) notify(data.message);
    });

    return () => {
      activeSocket.disconnect();
      socketRef.current = null;
    };
  }, [session?.id, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendContent(contentToSend) {
    if (!contentToSend.trim() || !session || !user?.id) return;

    if (!isUnlocked && freeUsed >= 5) {
      setShowPaywall(true);
      return;
    }

    socketRef.current?.emit("send-chat", {
      sessionId: session.id,
      senderId: user.id,
      senderName: user.username,
      content: contentToSend,
    });
    setText("");
  }

  function sendMessage(e) {
    e.preventDefault();
    sendContent(text);
  }

  async function handleUnlock() {
    if (!session?.id) return;
    setUnlocking(true);
    try {
      const paymentOrderId = isIndividual ? await payForService("PEER_CONNECT") : null;
      const res = await api("/user/peer/unlock", {
        method: "POST",
        body: JSON.stringify({ sessionId: session.id, paymentOrderId }),
      });
      setSession(res.session);
      setIsUnlocked(true);
      setShowPaywall(false);
      if (onRefresh) onRefresh();
      if (notify) notify(isIndividual ? "Peer Connect unlocked. Payment completed with Razorpay." : `Unlocked 30 minutes of Peer Chat (${unlockCost} Eternian Money deducted)!`);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setUnlocking(false);
    }
  }

  const filteredMembers = allMembers.filter((m) =>
    (m.username || "").toLowerCase().includes(search.toLowerCase())
  );

  const activePartnerName =
    selectedMember?.username || session?.provider?.username || "Peer Supporter";
  const activePartnerBio =
    selectedMember?.bio || "Trained Student Peer Listener · Safe & Confidential";

  const remainingFree = Math.max(0, 5 - freeUsed);
  const progressPct = isUnlocked ? 100 : Math.min(100, (remainingFree / 5) * 100);

  return (
    <div className="usr-section">
      <style>{`
        .peer-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.15rem;
          flex-wrap: wrap;
        }
        .peer-top-bar h1 {
          margin: 2px 0 4px;
          font-size: clamp(1.55rem, 4.2vw, 2rem);
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .peer-header-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .peer-trial-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: #ffffff;
          border: 1px solid #e4d8f8;
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 0.8rem;
          font-weight: 700;
          color: #24074d;
          box-shadow: 0 6px 16px rgba(45, 16, 84, 0.05);
        }
        .peer-trial-bar {
          width: 58px;
          height: 6px;
          border-radius: 999px;
          background: #ece3fa;
          overflow: hidden;
        }
        .peer-trial-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.3s ease;
        }
        .peer-shell {
          display: grid;
          grid-template-columns: 320px minmax(0, 1fr);
          height: 630px;
          background: #ffffff;
          border-radius: 24px;
          border: 1px solid #e4daf5;
          overflow: hidden;
          box-shadow: 0 18px 42px rgba(36, 7, 77, 0.08);
        }

        /* Sidebar */
        .peer-sidebar {
          display: flex;
          flex-direction: column;
          border-right: 1px solid #ece3fa;
          background: #fcfaff;
          height: 100%;
          overflow: hidden;
          min-width: 0;
        }
        .peer-sidebar-head {
          padding: 16px 18px;
          background: linear-gradient(135deg, #24074d 0%, #3b126e 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .peer-search-box {
          padding: 12px 14px;
          border-bottom: 1px solid #efe7fb;
          background: #ffffff;
          position: relative;
        }
        .peer-search-box svg {
          position: absolute;
          left: 26px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .peer-search-input {
          width: 100%;
          padding: 9px 14px 9px 36px;
          border-radius: 999px;
          border: 1px solid #e2d6f5;
          background: #f8f5fc;
          font-size: 16px;
          outline: none;
          color: #160c28;
          box-sizing: border-box;
          transition: border-color 0.18s ease, background 0.18s ease;
        }
        .peer-search-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
        }
        .peer-member-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          cursor: pointer;
          border-bottom: 1px solid #f4effc;
          border-left: 3px solid transparent;
          transition: background 0.16s ease, border-color 0.16s ease;
        }
        .peer-member-row:hover {
          background: #f5effd;
        }
        .peer-member-row.active {
          background: #efe7fb;
          border-left-color: #24074d;
        }

        /* Conversation Pane */
        .peer-chat-pane {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 0;
          min-width: 0;
          background-color: #f6f2fc;
          background-image: radial-gradient(#dfd3f5 0.75px, transparent 0.75px);
          background-size: 18px 18px;
          overflow: hidden;
        }
        .peer-chat-topbar {
          padding: 14px 20px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(8px);
          border-bottom: 1px solid #e8dff7;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .peer-unlock-btn {
          width: auto !important;
          white-space: nowrap;
          padding: 8px 16px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 14px rgba(36, 7, 77, 0.2);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .peer-unlock-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 18px rgba(36, 7, 77, 0.28);
        }
        .peer-icebreaker-btn {
          width: auto !important;
          max-width: 100%;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid #dfd2f7;
          background: #ffffff;
          color: #24074d;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 3px 10px rgba(36, 7, 77, 0.04);
          transition: all 0.18s ease;
        }
        .peer-icebreaker-btn:hover {
          background: #24074d;
          color: #ffffff;
          border-color: #24074d;
        }
        .peer-send-btn {
          width: 44px !important;
          min-width: 44px;
          height: 44px;
          padding: 0;
          border-radius: 50%;
          border: none;
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.16s ease, background 0.16s ease;
        }
        .peer-send-btn:not(:disabled):hover {
          transform: scale(1.05);
        }

        @media (max-width: 820px) {
          .peer-shell {
            grid-template-columns: 1fr;
            grid-template-rows: auto minmax(0, 1fr);
            height: calc(100dvh - 190px);
            min-height: 520px;
            border-radius: 18px;
          }
          .peer-sidebar {
            height: auto;
            max-height: none;
            border-right: none;
            border-bottom: 1px solid #ece3fa;
          }
          .peer-sidebar-head {
            padding: 10px 14px;
          }
          .peer-search-box {
            padding: 8px 12px;
          }
          .peer-sidebar > div:last-child {
            display: flex;
            flex-direction: row;
            overflow-x: auto;
            overflow-y: hidden;
            -webkit-overflow-scrolling: touch;
          }
          .peer-member-row {
            min-width: 210px;
            max-width: 240px;
            flex-shrink: 0;
            padding: 10px 12px;
            border-bottom: 3px solid transparent;
            border-right: 1px solid #f4effc;
            border-left: none;
          }
          .peer-member-row.active {
            border-left-color: transparent;
            border-bottom-color: #24074d;
          }
          .peer-chat-topbar {
            padding: 10px 14px;
          }
          .peer-chat-pane > div:nth-child(2) {
            padding: 14px !important;
          }
          .peer-chat-pane form {
            padding: 10px 12px !important;
          }
          .peer-chat-pane form input {
            font-size: 16px !important;
            padding: 10px 14px !important;
          }
        }
      `}</style>

      {/* HEADER + TRIAL PROGRESS + WALLET BALANCE */}
      <div className="peer-top-bar">
        <div>
          <div className="usr-kicker">SAFE STUDENT COMMUNITY · PEER LISTENERS</div>
          <h1>Peer Connect</h1>
          <p className="usr-sub">Empathetic 1-on-1 text support with trained student peers</p>
        </div>

        <div className="peer-header-right">
          <div className="peer-trial-pill">
            <span>
              {isUnlocked
                ? "✓ 30-Min Session Unlocked"
                : `${remainingFree} / 5 Free Messages`}
            </span>
            <div className="peer-trial-bar">
              <div
                className="peer-trial-fill"
                style={{
                  width: `${progressPct}%`,
                  background: isUnlocked
                    ? "#16a34a"
                    : remainingFree <= 1
                    ? "#d97706"
                    : "#4c1d95",
                }}
              />
            </div>
          </div>

          {!isIndividual && <div className="peer-trial-pill">
            <span>{balance} ETN</span>
          </div>}
        </div>
      </div>

      {/* SPLIT MESSENGER SHELL */}
      <div className="peer-shell">
        {/* LEFT SIDEBAR: Verified PEER_TO_PEER Listeners Only */}
        <div className="peer-sidebar">
          <div className="peer-sidebar-head">
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  background: "#efe7fb",
                  color: "#24074d",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "0.86rem",
                  flexShrink: 0,
                }}
              >
                {(user?.username || "ME").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.94rem" }}>{user?.username}</div>
                <div style={{ fontSize: "0.73rem", opacity: 0.82 }}>
                  {allMembers.length} Peer{allMembers.length === 1 ? "" : "s"} Online
                </div>
              </div>
            </div>
            <span
              style={{
                width: "9px",
                height: "9px",
                borderRadius: "50%",
                background: "#4ade80",
                boxShadow: "0 0 0 4px rgba(74, 222, 128, 0.22)",
              }}
            />
          </div>

          {/* Search Input */}
          <div className="peer-search-box">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="peer-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search peer listeners..."
            />
          </div>

          {/* Scrollable Peer Contacts */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {filteredMembers.length === 0 ? (
              <p
                style={{
                  textAlign: "center",
                  color: "#6b5e82",
                  fontSize: "0.85rem",
                  padding: "2rem 1rem",
                }}
              >
                No peer listeners available right now.
              </p>
            ) : (
              filteredMembers.map((member, idx) => {
                const isSelected =
                  selectedMember?.id === member.id || session?.provider_id === member.id;
                const avatarBg = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];

                return (
                  <div
                    key={member.id}
                    className={`peer-member-row ${isSelected ? "active" : ""}`}
                    onClick={() => openMemberChat(member)}
                  >
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <div
                        style={{
                          width: "42px",
                          height: "42px",
                          borderRadius: "50%",
                          background: isSelected ? "#24074d" : avatarBg,
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: "0.86rem",
                          boxShadow: "0 4px 10px rgba(36, 7, 77, 0.14)",
                        }}
                      >
                        {(member.username || "PR").slice(0, 2).toUpperCase()}
                      </div>
                      <span
                        style={{
                          position: "absolute",
                          bottom: "1px",
                          right: "1px",
                          width: "10px",
                          height: "10px",
                          borderRadius: "50%",
                          background: "#22c55e",
                          border: "2px solid #ffffff",
                        }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                        <strong
                          style={{
                            fontSize: "0.92rem",
                            color: "#160c28",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {member.username}
                        </strong>
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 700,
                            padding: "2px 7px",
                            borderRadius: "999px",
                            background: isSelected ? "#24074d" : "#efe7fb",
                            color: isSelected ? "#ffffff" : "#4c1d95",
                            flexShrink: 0,
                          }}
                        >
                          Peer
                        </span>
                      </div>
                      <small
                        style={{
                          display: "block",
                          color: "#6b5e82",
                          fontSize: "0.78rem",
                          marginTop: "2px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {member.bio || "Trained student listener · Tap to chat"}
                      </small>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: Conversation View */}
        <div className="peer-chat-pane">
          {/* Chat Top Bar */}
          <div className="peer-chat-topbar">
            <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
              <div
                style={{
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #24074d 0%, #5b21b6 100%)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  flexShrink: 0,
                }}
              >
                {activePartnerName.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 800, color: "#160c28", fontSize: "0.98rem" }}>
                    {activePartnerName}
                  </span>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "999px",
                      background: "#dcfce7",
                      color: "#15803d",
                    }}
                  >
                    ● Peer Listener
                  </span>
                </div>
                <div style={{ fontSize: "0.77rem", color: "#6b5e82", marginTop: "1px" }}>
                  {loadingChat ? "Syncing conversation..." : activePartnerBio}
                </div>
              </div>
            </div>

            {!isUnlocked && session && (
              <button
                type="button"
                className="peer-unlock-btn"
                disabled={unlocking}
                onClick={handleUnlock}
              >
                {unlocking ? "Unlocking..." : `Unlock 30 Mins (${unlockCost} ${isIndividual ? "₹" : "ETN"})`}
              </button>
            )}
            {session && session.status !== "CANCELLED" && session.status !== "COMPLETED" && (
              <button
                type="button"
                className="peer-unlock-btn"
                disabled={cancellingSession}
                onClick={async () => {
                  setCancellingSession(true);
                  await cancelUserSession(session.id, {
                    notify,
                    onCancelled: async () => {
                      setSession((current) => current ? { ...current, status: "CANCELLED" } : current);
                      setIsUnlocked(false);
                      socketRef.current?.disconnect();
                      if (onRefresh) await onRefresh();
                    },
                  });
                  setCancellingSession(false);
                }}
              >
                {cancellingSession ? "Cancelling..." : "Cancel chat & request refund"}
              </button>
            )}
          </div>

          {/* Scrollable Chat Messages */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {!session && allMembers.length === 0 ? (
              <div
                style={{
                  margin: "auto",
                  textAlign: "center",
                  maxWidth: "380px",
                  background: "rgba(255, 255, 255, 0.92)",
                  padding: "22px 20px",
                  borderRadius: "20px",
                  border: "1px solid #e6ddf5",
                }}
              >
                <div style={{ fontSize: "1.6rem", marginBottom: "6px" }}>💬</div>
                <strong style={{ display: "block", color: "#160c28", fontSize: "0.98rem" }}>
                  No Peer Listeners Online
                </strong>
                <p style={{ color: "#6b5e82", fontSize: "0.82rem", margin: "4px 0 0" }}>
                  Trained peer supporters will appear here once assigned by your admin.
                </p>
              </div>
            ) : messages.length === 0 ? (
              <div
                style={{
                  margin: "auto",
                  textAlign: "center",
                  maxWidth: "380px",
                  background: "rgba(255, 255, 255, 0.92)",
                  backdropFilter: "blur(6px)",
                  padding: "22px 20px",
                  borderRadius: "20px",
                  border: "1px solid #e6ddf5",
                  boxShadow: "0 10px 24px rgba(36, 7, 77, 0.05)",
                }}
              >
                <div style={{ fontSize: "1.6rem", marginBottom: "6px" }}>💬</div>
                <strong style={{ display: "block", color: "#160c28", fontSize: "0.98rem" }}>
                  Start a conversation with {activePartnerName}
                </strong>
                <p style={{ color: "#6b5e82", fontSize: "0.82rem", margin: "4px 0 14px" }}>
                  Your first 5 messages are free. Pick an icebreaker or type below:
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "7px", alignItems: "center" }}>
                  {ICEBREAKERS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="peer-icebreaker-btn"
                      onClick={() => sendContent(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => {
                const isMine = m.sender_id === user?.id;
                const timeStr = m.created_at
                  ? new Date(m.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "";

                return (
                  <div
                    key={m.id || idx}
                    style={{
                      alignSelf: isMine ? "flex-end" : "flex-start",
                      maxWidth: "82%",
                      background: isMine
                        ? "linear-gradient(135deg, #24074d 0%, #3b126e 100%)"
                        : "#ffffff",
                      color: isMine ? "#ffffff" : "#160c28",
                      padding: "10px 15px",
                      borderRadius: isMine ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                      border: isMine ? "none" : "1px solid #ebe2fa",
                      boxShadow: "0 3px 10px rgba(22, 12, 40, 0.06)",
                      fontSize: "0.9rem",
                      lineHeight: 1.45,
                      wordBreak: "break-word",
                    }}
                  >
                    {!isMine && (
                      <small
                        style={{
                          display: "block",
                          fontWeight: 700,
                          fontSize: "0.72rem",
                          color: "#5b21b6",
                          marginBottom: "3px",
                        }}
                      >
                        {m.sender_name || activePartnerName}
                      </small>
                    )}
                    <div>{m.content}</div>
                    <div
                      style={{
                        fontSize: "0.68rem",
                        opacity: 0.72,
                        textAlign: "right",
                        marginTop: "4px",
                      }}
                    >
                      {timeStr} {isMine ? "✓✓" : ""}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Bottom Paywall or Message Input Bar */}
          {showPaywall && !isUnlocked ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
                padding: "14px 20px",
                background: "#efe7fb",
                borderTop: "1px solid #dfd3f5",
              }}
            >
              <div style={{ fontSize: "0.86rem", color: "#160c28" }}>
                <strong>You&apos;ve used your 5 free messages!</strong>{" "}
                <span style={{ color: "#4b3b66" }}>
                  Unlock 30 minutes of unlimited peer chat for {unlockCost} {isIndividual ? "INR via Razorpay" : "Eternian Money"}.
                </span>
              </div>
              <button
                type="button"
                className="peer-unlock-btn"
                disabled={unlocking}
                onClick={handleUnlock}
              >
                {unlocking ? "Unlocking..." : `Unlock 30 Mins (${unlockCost} ${isIndividual ? "₹" : "ETN"})`}
              </button>
            </div>
          ) : (
            <form
              onSubmit={sendMessage}
              style={{
                padding: "12px 18px",
                background: "#ffffff",
                borderTop: "1px solid #e6ddf5",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <input
                type="text"
                placeholder={
                  session
                    ? `Message ${activePartnerName}...`
                    : "Select a peer listener to start chatting..."
                }
                value={text}
                disabled={!session}
                onChange={(e) => setText(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "11px 18px",
                  borderRadius: "999px",
                  border: "1px solid #dfd3f5",
                  background: "#f8f5fc",
                  fontSize: "16px",
                  outline: "none",
                  color: "#160c28",
                }}
              />
              <button
                type="submit"
                className="peer-send-btn"
                disabled={!text.trim() || !session}
                title="Send Message"
                style={{
                  background:
                    !text.trim() || !session
                      ? "#d5c8ec"
                      : "linear-gradient(135deg, #24074d 0%, #4c1d95 100%)",
                  cursor: !text.trim() || !session ? "not-allowed" : "pointer",
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
