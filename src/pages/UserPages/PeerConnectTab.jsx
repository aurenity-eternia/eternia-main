import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Search,
  Send,
  Lock,
  MessageCircle,
  Users,
  Wallet,
  XCircle,
  ArrowLeft,
} from "lucide-react";
import { api, SOCKET_BASE_URL } from "../../api";
import { payForService } from "../../utils/servicePayment";
import { cancelUserSession } from "../../utils/cancelSession";
import { raiseComplaint } from "../../utils/raiseComplaint";
import "../../style/PeerConnectTab.css";

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
  "linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)",
  "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
  "linear-gradient(135deg, #7c3aed 0%, #4c1d95 100%)",
];

const ICEBREAKERS = [
  "Hey! Just needed someone to talk to",
  "Feeling a bit overwhelmed lately",
  "Have a few minutes to chat?",
];

const ALLOWED_PEER_ROLES = new Set(["PEER_TO_PEER", "PEER"]);

function isTrainedPeerAccount(account, currentUserId) {
  if (!account || account.id === currentUserId) return false;
  const role = String(account.role || "").trim().toUpperCase();
  return ALLOWED_PEER_ROLES.has(role);
}

function formatDateLabel(dateStr) {
  if (!dateStr) return "Today";
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return "Today";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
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
  const [mobileView, setMobileView] = useState("LIST"); // "LIST" | "CHAT"
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [freeUsed, setFreeUsed] = useState(0);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [cancellingSession, setCancellingSession] = useState(false);
  const [requestSecondsLeft, setRequestSecondsLeft] = useState(300);
  const [choosingReplacementPeer, setChoosingReplacementPeer] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  const unlockCost = pricing?.price ?? pricing?.price_eternian ?? 5;
  const isIndividual = String(user?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  const allMembers = React.useMemo(() => {
    const map = new Map();
    (peers || []).forEach((p) => {
      if (isTrainedPeerAccount(p, user?.id)) {
        map.set(p.id, p);
      }
    });
    (sessions || [])
      .filter(
        (s) =>
          String(s.session_type || "").toUpperCase() === "PEER" &&
          s.student_id === user?.id &&
          s.provider_id
      )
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

  async function openMemberChat(member = null, switchToMobileChat = false) {
    if (!user?.id) return;
    if (member && !isTrainedPeerAccount(member, user.id)) {
      if (notify) notify("Peer chat is only available with trained Peer Supporters.");
      return;
    }

    setSelectedMember(member || null);
    if (switchToMobileChat) setMobileView("CHAT");
    setLoadingChat(true);

    try {
      const previous = (sessions || [])
        .filter((item) => String(item.session_type || "").toUpperCase() === "PEER" && item.student_id === user.id && item.provider_id === member?.id)
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
      if (previous) {
        const result = await api(`/user/sessions/${previous.id}/messages`);
        const activePaid = previous.is_paid_unlocked && (!previous.paid_until || new Date(previous.paid_until) > new Date());
        setSession(previous);
        setFreeUsed(previous.free_messages_used || 0);
        setIsUnlocked(Boolean(activePaid));
        setShowPaywall(!activePaid && (previous.free_messages_used || 0) >= 5);
        setMessages((result.messages || []).map((m) => ({ ...m, sender_name: m.sender?.username || member?.username || "Peer Supporter" })));
        return;
      }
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

  async function startNewPeerRequest() {
    if (!user?.id) return;
    setLoadingChat(true);
    setSelectedMember(null);
    setMobileView("CHAT");
    try {
      const res = await api("/user/peer/chat", { method: "POST", body: JSON.stringify({ newRequest: true }) });
      setSession(res.session);
      setMessages(res.messages || []);
      setFreeUsed(res.session?.free_messages_used || 0);
      setIsUnlocked(Boolean(res.session?.is_paid_unlocked && (!res.session?.paid_until || new Date(res.session.paid_until) > new Date())));
      setShowPaywall(false);
    } catch (err) { notify?.(err.message); }
    finally { setLoadingChat(false); }
  }

  async function requestSpecificPeer(peer) {
    setLoadingChat(true);
    setSelectedMember(peer);
    setMobileView("CHAT");
    try {
      let result;
      if (session?.status === "EXPIRED" && isUnlocked) {
        result = await api(`/user/peer/requests/${session.id}/change-peer`, { method: "POST", body: JSON.stringify({ peerId: peer.id }) });
        notify?.(`Your paid request was sent to ${peer.username}.`);
      } else {
        result = await api("/user/peer/chat", { method: "POST", body: JSON.stringify({ peerId: peer.id, newRequest: true }) });
        setIsUnlocked(false);
      }
      setSession(result.session);
      setMessages(result.messages || []);
      setShowPaywall(false);
      setChoosingReplacementPeer(false);
    } catch (err) { notify?.(err.message); }
    finally { setLoadingChat(false); }
  }

  useEffect(() => {
    if (!user?.id) return;
    const latestPeerSession = (sessions || [])
      .filter((item) => String(item.session_type || "").toUpperCase() === "PEER" && item.student_id === user.id)
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
    if (latestPeerSession) {
      const peer = latestPeerSession.provider || latestPeerSession.requested_peer || null;
      if (peer) setSelectedMember(peer);
      setSession(latestPeerSession);
      setFreeUsed(latestPeerSession.free_messages_used || 0);
      const paid = latestPeerSession.is_paid_unlocked && (!latestPeerSession.paid_until || new Date(latestPeerSession.paid_until) > new Date());
      setIsUnlocked(Boolean(paid));
      setShowPaywall(!paid && (latestPeerSession.free_messages_used || 0) >= 5);
      api(`/user/sessions/${latestPeerSession.id}/messages`)
        .then((result) => setMessages((result.messages || []).map((m) => ({ ...m, sender_name: m.sender?.username || peer?.username || "Peer supporter" }))))
        .catch(() => {});
      return;
    }
    if (allMembers.length > 0 && !selectedMember) {
      openMemberChat(allMembers[0], false);
    }
  }, [allMembers.length, user?.id]);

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
    if (!session?.id || !isUnlocked || session.provider_id || session.status !== "PENDING") return;
    const started = new Date(session.created_at || Date.now()).getTime();
    let timeoutMinutes = 5;
    const poll = async () => {
      try {
        const result = await api(`/user/peer/requests/${session.id}`);
        timeoutMinutes = result.requestTimeoutMinutes || timeoutMinutes;
        setRequestSecondsLeft(Math.max(0, Math.ceil((started + timeoutMinutes * 60000 - Date.now()) / 1000)));
        setSession(result.session);
        if (result.session.provider_id) {
          setSelectedMember(result.session.provider);
          setMobileView("CHAT");
        }
      } catch { /* A cancelled or expired request is handled by the request window UI. */ }
    };
    setRequestSecondsLeft(300);
    poll();
    const timer = setInterval(poll, 15000);
    return () => clearInterval(timer);
  }, [session?.id, session?.provider_id, session?.status, isUnlocked]);

  async function reportCurrentChat() {
    await raiseComplaint(session?.id, notify);
  }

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
      if (notify) {
        notify(
          isIndividual
            ? "Peer Connect unlocked. Payment completed with Razorpay."
            : `Unlocked 30 minutes of Peer Chat (${unlockCost} Eternian Money deducted)!`
        );
      }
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
      <div className="peer-wrapper">
        {/* HERO HEADER */}
        {/* <div className="peer-hero">
          <div>
            <div className="peer-badge">
              <Users size={13} strokeWidth={2.2} />
              <span>SAFE STUDENT COMMUNITY · PEER LISTENERS</span>
            </div>
            <h1>Peer Connect</h1>
            <p className="peer-hero-sub">
              Empathetic 1-on-1 text support with trained student peers.
            </p>
          </div>

          <div className="peer-header-right">
            <div className="peer-trial-pill">
              <span>
                {isUnlocked
                  ? "30-Min Session Unlocked"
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
                        : "#5c347d",
                  }}
                />
              </div>
            </div>

            {!isIndividual && (
              <div className="peer-trial-pill">
                <Wallet size={15} color="#5c347d" />
                <span>{balance} ETN</span>
              </div>
            )}
          </div>
        </div> */}

        {/* WHATSAPP-STYLE SPLIT MESSENGER SHELL */}
        <div className={`peer-shell ${mobileView === "CHAT" ? "peer-shell--chat-open" : ""}`}>
          {/* LEFT SIDEBAR: CHATS LIST */}
          <div className="peer-sidebar">
            <div className="peer-sidebar-head">
              <div className="peer-sidebar-user">
                <div className="peer-sidebar-avatar">
                  {(user?.username || "ME").slice(0, 2).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="peer-sidebar-name">{user?.username}</div>
                  <div className="peer-sidebar-count">
                    {allMembers.length} Peer{allMembers.length === 1 ? "" : "s"} Online
                  </div>
                </div>
              </div>
              <span className="peer-online-dot" />
            </div>

            <div className="peer-search-box">
              <Search size={14} className="peer-search-icon" />
              <input
                type="text"
                className="peer-search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search or start new chat"
              />
            </div>

            <button type="button" className="peer-request-all-btn" onClick={startNewPeerRequest}>
              Request all peers
            </button>
            <small style={{ padding: "0 14px 8px", color: "#756887" }}>{choosingReplacementPeer ? "Choose a peer to receive your existing paid request." : "Only peers you have already talked to appear here."}</small>

            <div className="peer-member-list">
              {filteredMembers.length === 0 ? (
                <p className="peer-empty-sidebar">
                  No previous peer conversations yet. Request all peers to start a chat.
                </p>
              ) : (
                filteredMembers.map((member, idx) => {
                  const memberName = member.full_name || member.username || member.name || member.public_id || "Peer supporter";
                  const isSelected =
                    selectedMember?.id === member.id || session?.provider_id === member.id;
                  const avatarBg = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];

                  return (
                    <div
                      key={member.id}
                      className={`peer-member-row ${isSelected ? "active" : ""}`}
                      onClick={() => openMemberChat(member, true)}
                    >
                      <div className="peer-avatar-wrap">
                        <div
                          className="peer-member-avatar"
                          style={{ background: isSelected ? "#5c347d" : avatarBg }}
                        >
                          {member.profile_photo_url
                            ? <img src={member.profile_photo_url} alt="" style={{ width: "100%", height: "100%", borderRadius: "inherit", objectFit: "cover" }} />
                            : memberName.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="peer-member-status-dot" />
                      </div>

                      <div className="peer-member-meta">
                        <div className="peer-member-top">
                          <strong className="peer-member-name">{memberName}</strong>
                          <span className="peer-member-role">Peer supporter</span>
                        </div>
                        <small className="peer-member-bio">
                          {member.specialty ? `${member.specialty} · ` : ""}{member.bio || "Trained student listener"}
                          {Number(member.experience_years) > 0 ? ` · ${member.experience_years} years' experience` : ""}
                        </small>
                        {Array.isArray(member.skills) && member.skills.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 5 }}>
                            {member.skills.slice(0, 5).map((skill) => <span key={skill} style={{ borderRadius: 999, padding: "3px 7px", background: "#f3edf9", color: "#5b3b76", fontSize: ".68rem" }}>{skill}</span>)}
                          </div>
                        )}
                      </div>
                      <button type="button" className="peer-request-button" onClick={(event) => { event.stopPropagation(); requestSpecificPeer(member); }}>
                        {choosingReplacementPeer ? "Choose" : "Request"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANE: CONVERSATION */}
          <div className="peer-chat-pane">
            <div className="peer-chat-topbar">
              <div className="peer-partner-info">
                <button
                  type="button"
                  className="peer-back-btn"
                  aria-label="Back to chats"
                  onClick={() => setMobileView("LIST")}
                >
                  <ArrowLeft size={17} />
                </button>

                <div className="peer-partner-avatar">
                  {activePartnerName.slice(0, 2).toUpperCase()}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div className="peer-partner-title-row">
                    <span className="peer-partner-name">{activePartnerName}</span>
                    <span className="peer-listener-badge">online</span>
                  </div>
                  <div className="peer-partner-bio">
                    {loadingChat ? "Syncing conversation..." : activePartnerBio}
                  </div>
                </div>
              </div>

              <div className="peer-topbar-actions">
                {session?.provider_id && <button type="button" className="peer-cancel-btn" onClick={reportCurrentChat}>Report</button>}
                {!isUnlocked && session && (
                  <button
                    type="button"
                    className="peer-unlock-btn"
                    disabled={unlocking}
                    onClick={handleUnlock}
                  >
                    <Lock size={13} />
                    <span>
                      {unlocking
                        ? "Unlocking..."
                        : `Unlock 30m (${unlockCost} ${isIndividual ? "₹" : "ETN"})`}
                    </span>
                  </button>
                )}

                {session &&
                  session.status !== "CANCELLED" &&
                  session.status !== "COMPLETED" && (
                    <button
                      type="button"
                      className="peer-cancel-btn"
                      disabled={cancellingSession}
                      onClick={async () => {
                        setCancellingSession(true);
                        await cancelUserSession(session.id, {
                          notify,
                          onCancelled: async () => {
                            setSession((current) =>
                              current ? { ...current, status: "CANCELLED" } : current
                            );
                            setIsUnlocked(false);
                            socketRef.current?.disconnect();
                            if (onRefresh) await onRefresh();
                          },
                        });
                        setCancellingSession(false);
                      }}
                    >
                      <XCircle size={14} />
                      <span>{cancellingSession ? "Cancelling..." : "Cancel"}</span>
                    </button>
                  )}
              </div>
            </div>

            {(["PENDING", "EXPIRED"].includes(session?.status)) && isUnlocked && !session.provider_id && (
              <div className="peer-paywall">
                <strong>{requestSecondsLeft > 0 ? "Finding a peer supporter…" : "No peer accepted this request."}</strong>
                {requestSecondsLeft > 0 ? <span> Peers have {Math.floor(requestSecondsLeft / 60)}:{String(requestSecondsLeft % 60).padStart(2, "0")} to accept.</span> : <span> Choose a next step below.</span>}
                {requestSecondsLeft === 0 && <button type="button" className="peer-cancel-btn" onClick={() => cancelUserSession(session.id, { notify, onCancelled: () => setSession({ ...session, status: "CANCELLED" }) })}>Request refund</button>}
                {requestSecondsLeft === 0 && <button type="button" className="peer-unlock-btn" onClick={() => openMemberChat(null, false)}>Request again</button>}
                {requestSecondsLeft === 0 && isUnlocked && <button type="button" className="peer-cancel-btn" onClick={() => { setChoosingReplacementPeer(true); setMobileView("LIST"); }}>Change peer</button>}
                {requestSecondsLeft === 0 && <button type="button" className="peer-cancel-btn" onClick={() => { setSession(null); setSelectedMember(null); setMobileView("LIST"); }}>Come back later</button>}
              </div>
            )}
            {session?.status === "CANCELLED" && (
              <div className="peer-paywall">
                <strong>This peer request was cancelled.</strong>
                <span>{session.cancellation_reason || "You can start another request whenever you’re ready."}</span>
                <button type="button" className="peer-request-all-btn" onClick={startNewPeerRequest}>Start a new request</button>
              </div>
            )}
            <div className="peer-messages">
              {!session && allMembers.length === 0 ? (
                <div className="peer-empty-card">
                  <div className="peer-empty-icon">
                    <MessageCircle size={22} />
                  </div>
                  <strong className="peer-empty-title">No Peer Listeners Online</strong>
                  <p className="peer-empty-copy">
                    Trained peer supporters will appear here once assigned by your admin.
                  </p>
                </div>
              ) : messages.length === 0 ? (
                <div className="peer-empty-card">
                  <div className="peer-empty-icon">
                    <MessageCircle size={22} />
                  </div>
                  <strong className="peer-empty-title">
                    Start a conversation with {activePartnerName}
                  </strong>
                  <p className="peer-empty-copy">
                    Your first 5 messages are free. Pick an icebreaker or type below:
                  </p>
                  <div className="peer-icebreakers">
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
                  const prev = idx > 0 ? messages[idx - 1] : null;
                  const isGroupedTop = prev && prev.sender_id === m.sender_id;

                  const dateLabel = formatDateLabel(m.created_at);
                  const prevDateLabel = prev ? formatDateLabel(prev.created_at) : null;
                  const showDateDivider = idx === 0 || dateLabel !== prevDateLabel;

                  const timeStr = m.created_at
                    ? new Date(m.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";

                  return (
                    <React.Fragment key={m.id || idx}>
                      {showDateDivider && (
                        <div className="peer-date-divider">{dateLabel}</div>
                      )}
                      <div
                        className={`peer-bubble ${
                          isMine ? "peer-bubble--mine" : "peer-bubble--other"
                        } ${isGroupedTop ? "peer-bubble--grouped-top" : ""}`}
                      >
                        {!isMine && !isGroupedTop && (
                          <small className="peer-bubble-sender">
                            {m.sender_name || activePartnerName}
                          </small>
                        )}
                        <span>{m.content}</span>
                        <span className="peer-bubble-meta">
                          <span>{timeStr}</span>
                          {isMine && (
                            <span className="peer-bubble-ticks--read">✓✓</span>
                          )}
                        </span>
                      </div>
                    </React.Fragment>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {showPaywall && !isUnlocked ? (
              <div className="peer-paywall">
                <div className="peer-paywall-copy">
                  <Lock size={16} color="#5c347d" />
                  <div>
                    <strong>You&apos;ve used your 5 free messages.</strong>{" "}
                    <span style={{ color: "#514b61" }}>
                      Unlock 30 minutes of unlimited peer chat for {unlockCost}{" "}
                      {isIndividual ? "INR via Razorpay" : "Eternian Money"}.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="peer-unlock-btn"
                  disabled={unlocking}
                  onClick={handleUnlock}
                >
                  {unlocking
                    ? "Unlocking..."
                    : `Unlock 30 Mins (${unlockCost} ${isIndividual ? "₹" : "ETN"})`}
                </button>
              </div>
            ) : (
              <form onSubmit={sendMessage} className="peer-composer">
                <input
                  type="text"
                  className="peer-composer-input"
                  placeholder={
                    session
                      ? "Type a message"
                      : "Select a peer listener to start chatting..."
                  }
                  value={text}
                  disabled={!session}
                  onChange={(e) => setText(e.target.value)}
                />
                <button
                  type="submit"
                  className="peer-send-btn"
                  disabled={!text.trim() || !session}
                  title="Send Message"
                >
                  <Send size={18} strokeWidth={2.2} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
