import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const SHARED_CONTENT_STYLES = `
  .cnt-wrap {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding-bottom: 2.25rem;
  }
  .cnt-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
  }
  .cnt-kicker {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #8b7ca6;
  }
  .cnt-title {
    margin: 2px 0 4px;
    font-size: 2.15rem;
    font-weight: 800;
    color: #160c28;
    letter-spacing: -0.025em;
    line-height: 1.12;
  }
  .cnt-sub {
    margin: 0;
    font-size: 0.88rem;
    color: #6b5e82;
  }
  .cnt-card {
    background: rgba(255, 255, 255, 0.96);
    border-radius: 22px;
    padding: 20px 24px;
    border: 1px solid #ebe2fa;
    box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
  }
  .cnt-banner {
    background: linear-gradient(135deg, #2d0c5e 0%, #4c1d95 100%);
    color: #ffffff;
    border-radius: 20px;
    padding: 18px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    box-shadow: 0 12px 26px rgba(36, 7, 77, 0.18);
  }
  .cnt-pills {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid #e7ddf7;
  }
  .cnt-pill {
    width: auto !important;
    margin: 0 !important;
    padding: 7px 16px;
    border-radius: 999px;
    border: none;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.16s ease;
  }
  .cnt-pill.active {
    background: #24074d;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
  }
  .cnt-pill.inactive {
    background: transparent;
    color: #5b4d73;
  }
  .cnt-pill.inactive:hover {
    background: #f2ebfc;
    color: #24074d;
  }
  .cnt-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 15px 18px;
    border-radius: 18px;
    border: 1px solid #ece3fa;
    background: #ffffff;
    box-shadow: 0 6px 18px rgba(45, 16, 84, 0.03);
    transition: border-color 0.16s ease, transform 0.16s ease;
    flex-wrap: wrap;
  }
  .cnt-row:hover {
    border-color: #d2bff5;
    transform: translateY(-1px);
  }
  .cnt-step-badge {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: #efe7fb;
    color: #3b126e;
    font-size: 0.84rem;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .cnt-meta-chip {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 999px;
    background: #f5f1fc;
    color: #5b4d73;
    font-size: 0.71rem;
    font-weight: 600;
  }
  .cnt-input {
    width: 100%;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid #e7ddf7;
    background: #ebe4f5;
    color: #160c28;
    font-size: 0.84rem;
    font-weight: 500;
    outline: none;
    box-sizing: border-box;
    transition: border-color 0.16s ease, background 0.16s ease;
  }
  .cnt-input::placeholder {
    color: #8b7ca6;
  }
  .cnt-input:focus {
    border-color: #6d28d9;
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.1);
  }
  .cnt-primary-btn {
    width: auto !important;
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 10px 20px;
    border-radius: 999px;
    border: none;
    background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
    color: #ffffff;
    font-size: 0.83rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    box-shadow: 0 8px 18px rgba(36, 7, 77, 0.2);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .cnt-primary-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 12px 24px rgba(36, 7, 77, 0.28);
  }
  .cnt-primary-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

export function TrainingTab({ notify }) {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  async function loadModules() {
    try {
      const res = await api("/admin/training");
      setModules(res.modules || []);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadModules();
  }, []);

  const publishedCount = useMemo(
    () => modules.filter((m) => m.is_published).length,
    [modules]
  );

  const activePercent =
    modules.length > 0 ? Math.round((publishedCount / modules.length) * 100) : 100;

  async function handleToggle(mod) {
    setTogglingId(mod.id);
    try {
      await api(`/admin/training/${mod.id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ is_published: !mod.is_published }),
      });
      if (notify) {
        notify(
          `"${mod.title}" ${mod.is_published ? "moved to Draft" : "published"}.`
        );
      }
      await loadModules();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="cnt-wrap">
      <style>{SHARED_CONTENT_STYLES}</style>

      <div className="cnt-header">
        <div>
          <div className="cnt-kicker">LEARNING CONTENT</div>
          <h1 className="cnt-title">Training</h1>
          <p className="cnt-sub">
            Shape a clear, thoughtful learning path for every peer supporter.
          </p>
        </div>
      </div>

      {/* Curriculum Banner */}
      <div className="cnt-banner">
        <div>
          <div style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", opacity: 0.78, textTransform: "uppercase" }}>
            PEER CERTIFICATION PATH
          </div>
          <strong style={{ display: "block", fontSize: "1.15rem", marginTop: "2px" }}>
            {modules.length} {modules.length === 1 ? "training module" : "training modules"}
          </strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              padding: "6px 14px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.16)",
              fontSize: "0.78rem",
              fontWeight: 700,
            }}
          >
            {activePercent}% curriculum active ({publishedCount}/{modules.length})
          </span>
        </div>
      </div>

      {/* Modules List */}
      {loading ? (
        <div className="cnt-card" style={{ textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
          Loading training modules...
        </div>
      ) : modules.length === 0 ? (
        <div className="cnt-card" style={{ textAlign: "center", padding: "2.5rem 1.5rem", color: "#6b5e82" }}>
          <div style={{ fontSize: "1.75rem", marginBottom: "8px" }}>📚</div>
          <strong style={{ display: "block", color: "#160c28", fontSize: "1rem" }}>
            No training modules configured yet
          </strong>
          <span style={{ fontSize: "0.83rem" }}>
            Peer onboarding modules will appear here once added to the curriculum.
          </span>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {modules.map((m, idx) => {
            const stepNum = String(m.step_order ?? idx + 1).padStart(2, "0");
            return (
              <div key={m.id} className="cnt-row">
                <div style={{ display: "flex", alignItems: "flex-start", gap: "14px", flex: 1, minWidth: "240px" }}>
                  <div className="cnt-step-badge">{stepNum}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: "0.94rem", color: "#160c28" }}>
                      {m.title}
                    </strong>
                    {m.description && (
                      <p style={{ margin: "3px 0 8px", fontSize: "0.8rem", color: "#6b5e82", lineHeight: 1.4 }}>
                        {m.description}
                      </p>
                    )}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                      {m.duration_minutes != null && (
                        <span className="cnt-meta-chip">⏱ {m.duration_minutes} min</span>
                      )}
                      {m.module_type && (
                        <span className="cnt-meta-chip">{m.module_type}</span>
                      )}
                      {m.objectives_count != null && (
                        <span className="cnt-meta-chip">
                          {m.objectives_count} {m.objectives_count === 1 ? "objective" : "objectives"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={togglingId === m.id}
                  onClick={() => handleToggle(m)}
                  style={{
                    width: "auto",
                    margin: 0,
                    padding: "7px 15px",
                    borderRadius: "999px",
                    border: m.is_published ? "1px solid #a7f3d0" : "1px solid #e2d6f5",
                    background: m.is_published ? "#d1fae5" : "#f5f1fc",
                    color: m.is_published ? "#047857" : "#5b4d73",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {togglingId === m.id
                    ? "..."
                    : m.is_published
                    ? "● Published"
                    : "○ Draft"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SoundsTab({ notify }) {
  const [sounds, setSounds] = useState([]);
  const [tierFilter, setTierFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    category: "Relaxation",
    is_paid: false,
    price_eternian: 10,
    xp_reward: 25,
    etn_reward: 5,
  });
  const [audioFile, setAudioFile] = useState(null);
  const [detectedDuration, setDetectedDuration] = useState(0);

  async function loadSounds() {
    try {
      const res = await api("/admin/sounds");
      setSounds(res.sounds || []);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSounds();
  }, []);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFile(file);

    const tempAudio = document.createElement("audio");
    tempAudio.preload = "metadata";
    tempAudio.onloadedmetadata = () => {
      setDetectedDuration(Math.round(tempAudio.duration || 0));
      URL.revokeObjectURL(tempAudio.src);
    };
    tempAudio.src = URL.createObjectURL(file);
  }

  async function handleUploadSound(e) {
    e.preventDefault();
    if (!audioFile) {
      if (notify) notify("Please choose an audio file (.mp3, .wav, .m4a).");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("audio", audioFile);
      fd.append("title", form.title);
      fd.append("category", form.category);
      fd.append("is_paid", String(form.is_paid));
      fd.append("price_eternian", String(form.is_paid ? form.price_eternian : 0));
      fd.append("duration_seconds", String(detectedDuration));
      fd.append("xp_reward", String(form.xp_reward));
      fd.append("etn_reward", String(form.etn_reward));

      await api("/admin/sounds", {
        method: "POST",
        body: fd,
      });

      setForm({
        title: "",
        category: "Relaxation",
        is_paid: false,
        price_eternian: 10,
        xp_reward: 25,
        etn_reward: 5,
      });
      setAudioFile(null);
      setDetectedDuration(0);
      e.target.reset();

      if (notify) notify("Sound uploaded to Supabase!");
      await loadSounds();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteSound(sound) {
    try {
      await api(`/admin/sounds/${sound.id}`, { method: "DELETE" });
      if (notify) notify(`Deleted "${sound.title}".`);
      await loadSounds();
    } catch (err) {
      if (notify) notify(err.message);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sounds
      .filter((s) => {
        if (tierFilter === "ALL") return true;
        const isPaid = Boolean(s.is_paid || Number(s.price_eternian) > 0);
        return tierFilter === "PAID" ? isPaid : !isPaid;
      })
      .filter((s) => {
        if (!q) return true;
        return (
          (s.title || "").toLowerCase().includes(q) ||
          (s.category || "").toLowerCase().includes(q)
        );
      });
  }, [sounds, tierFilter, search]);

  return (
    <div className="cnt-wrap">
      <style>{SHARED_CONTENT_STYLES}</style>

      <div className="cnt-header">
        <div>
          <div className="cnt-kicker">WELLBEING LIBRARY</div>
          <h1 className="cnt-title">Sounds</h1>
          <p className="cnt-sub">
            Curate grounding audio and set 70% completion XP &amp; ETN rewards.
          </p>
        </div>

        <div className="cnt-pills">
          {[
            { id: "ALL", label: `All (${sounds.length})` },
            { id: "FREE", label: "Free" },
            { id: "PAID", label: "Paid" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cnt-pill ${tierFilter === tab.id ? "active" : "inactive"}`}
              onClick={() => setTierFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Upload Calming Sound Form */}
      <form className="cnt-card" onSubmit={handleUploadSound}>
        <h3 style={{ margin: "0 0 4px", fontSize: "1.02rem", fontWeight: 800, color: "#160c28" }}>
          Upload calming sound
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#7c6d96" }}>
          Users automatically earn the reward once they listen to 70% of the track.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", marginBottom: "10px" }}>
          <input
            className="cnt-input"
            placeholder="Track title (e.g. Rain on Bamboo)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <input
            className="cnt-input"
            placeholder="Category (e.g. Sleep, Focus, Calm)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          />
          <input
            type="file"
            accept="audio/*"
            className="cnt-input"
            onChange={handleFileChange}
            required
          />
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <select
            className="cnt-input"
            style={{ width: "130px" }}
            value={form.is_paid ? "PAID" : "FREE"}
            onChange={(e) => setForm({ ...form, is_paid: e.target.value === "PAID" })}
          >
            <option value="FREE">Free Track</option>
            <option value="PAID">Paid Track</option>
          </select>

          {form.is_paid && (
            <input
              type="number"
              min="1"
              className="cnt-input"
              style={{ width: "120px" }}
              placeholder="Unlock ETN"
              title="Unlock Price (ETN)"
              value={form.price_eternian}
              onChange={(e) => setForm({ ...form, price_eternian: e.target.value })}
            />
          )}

          <input
            type="number"
            min="0"
            className="cnt-input"
            style={{ width: "115px" }}
            placeholder="XP Reward"
            title="70% Completion XP Reward"
            value={form.xp_reward}
            onChange={(e) => setForm({ ...form, xp_reward: e.target.value })}
          />

          <input
            type="number"
            min="0"
            className="cnt-input"
            style={{ width: "115px" }}
            placeholder="ETN Reward"
            title="70% Completion ETN Reward"
            value={form.etn_reward}
            onChange={(e) => setForm({ ...form, etn_reward: e.target.value })}
          />

          <button type="submit" className="cnt-primary-btn" disabled={uploading}>
            {uploading ? "Uploading..." : "+ Upload Sound"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="cnt-card" style={{ textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
          Loading wellbeing audio library...
        </div>
      ) : sounds.length === 0 ? (
        <div
          className="cnt-card"
          style={{
            textAlign: "center",
            padding: "3.25rem 1.5rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "18px",
              background: "#efe7fb",
              color: "#4c1d95",
              fontSize: "1.5rem",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "14px",
            }}
          >
            🎵
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 800, color: "#160c28" }}>
            Add your first calming sound
          </h3>
          <p style={{ margin: 0, maxWidth: "420px", fontSize: "0.84rem", color: "#7c6d96", lineHeight: 1.5 }}>
            Upload meditations, nature recordings, grounding exercises, or ambient audio above for members to unwind.
          </p>
        </div>
      ) : (
        <div className="cnt-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.95rem", color: "#160c28" }}>
              Audio Tracks ({filtered.length})
            </strong>
            <input
              type="text"
              className="cnt-input"
              style={{ maxWidth: "260px", borderRadius: "999px", padding: "8px 16px" }}
              placeholder="Search tracks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {filtered.map((s) => {
              const isPaid = Boolean(s.is_paid || Number(s.price_eternian) > 0);
              return (
                <div key={s.id} className="cnt-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div className="cnt-step-badge">🎵</div>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.9rem", color: "#160c28" }}>
                        {s.title}
                      </strong>
                      <small style={{ fontSize: "0.73rem", color: "#8b7ca6" }}>
                        {s.category || "Ambient & Grounding"}
                        {s.duration_seconds
                          ? ` · ${Math.ceil(s.duration_seconds / 60)} min`
                          : ""}
                        {` · 70% Reward: +${s.xp_reward ?? 25} XP / +${s.etn_reward ?? 5} ETN`}
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        padding: "4px 11px",
                        borderRadius: "999px",
                        fontSize: "0.71rem",
                        fontWeight: 700,
                        background: isPaid ? "#fef3c7" : "#d1fae5",
                        color: isPaid ? "#b45309" : "#047857",
                      }}
                    >
                      {isPaid ? `${s.price_eternian} ETN` : "Free"}
                    </span>
                    <span className="cnt-meta-chip">
                      ▶ {s.plays_count ?? 0} plays
                    </span>
                    <button
                      type="button"
                      title="Delete track"
                      onClick={() => handleDeleteSound(s)}
                      style={{
                        width: "32px",
                        height: "32px",
                        padding: 0,
                        margin: 0,
                        borderRadius: "50%",
                        border: "1px solid #fee2e2",
                        background: "#fff5f5",
                        color: "#dc2626",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function QuestCardsTab({ notify }) {
  const [quests, setQuests] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [view, setView] = useState("QUESTIONS");
  const [form, setForm] = useState({ title: "", prompt: "", xp_reward: 10, category: "" });
  const [submitting, setSubmitting] = useState(false);

  async function loadQuests() {
    try {
      const res = await api("/admin/quests");
      setQuests(res.quests || []);
      setAnswers(res.answers || []);
    } catch (err) {
      if (notify) notify(err.message);
    }
  }

  useEffect(() => {
    loadQuests();
  }, []);

  async function handleAddQuest(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api("/admin/quests", { method: "POST", body: JSON.stringify(form) });
      setForm({ title: "", prompt: "", xp_reward: 10, category: "" });
      if (notify) notify("Quest card added.");
      await loadQuests();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteQuest(quest) {
    try {
      await api(`/admin/quests/${quest.id}`, { method: "DELETE" });
      if (notify) notify(`Removed "${quest.title}".`);
      await loadQuests();
    } catch (err) {
      if (notify) notify(err.message);
    }
  }

  return (
    <div className="cnt-wrap">
      <style>{SHARED_CONTENT_STYLES}</style>

      <div className="cnt-header">
        <div>
          <div className="cnt-kicker">DAILY ENGAGEMENT</div>
          <h1 className="cnt-title">Quest cards</h1>
          <p className="cnt-sub">
            Create small, rewarding steps toward everyday wellbeing.
          </p>
        </div>

        <div className="cnt-pills">
          <button
            type="button"
            className={`cnt-pill ${view === "QUESTIONS" ? "active" : "inactive"}`}
            onClick={() => setView("QUESTIONS")}
          >
            Questions ({quests.length})
          </button>
          <button
            type="button"
            className={`cnt-pill ${view === "ANSWERS" ? "active" : "inactive"}`}
            onClick={() => setView("ANSWERS")}
          >
            Answers ({answers.length})
          </button>
        </div>
      </div>

      {view === "QUESTIONS" ? (
        <>
          <form className="cnt-card" onSubmit={handleAddQuest}>
            <h3 style={{ margin: "0 0 4px", fontSize: "1.02rem", fontWeight: 800, color: "#160c28" }}>
              Add a question
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#7c6d96" }}>
              Publish a reflective prompt that awards XP when completed by students.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px", marginBottom: "10px" }}>
              <input
                className="cnt-input"
                placeholder="Question title (shown on card)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <input
                className="cnt-input"
                placeholder="Category (e.g. Gratitude, Mindfulness)"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              <input
                className="cnt-input"
                style={{ flex: 1, minWidth: "220px" }}
                placeholder="Description or reflection prompt"
                value={form.prompt}
                onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                required
              />
              <input
                type="number"
                className="cnt-input"
                style={{ width: "100px" }}
                value={form.xp_reward}
                onChange={(e) => setForm({ ...form, xp_reward: e.target.value })}
              />
              <button type="submit" className="cnt-primary-btn" disabled={submitting}>
                {submitting ? "Adding..." : "+ Add card"}
              </button>
            </div>
          </form>

          {quests.length === 0 ? (
            <div className="cnt-card" style={{ textAlign: "center", color: "#7c6d96", padding: "2rem" }}>
              No quest cards created yet. Add your first prompt above!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
              {quests.map((q) => (
                <div key={q.id} className="cnt-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: "220px" }}>
                    <div className="cnt-step-badge">✦</div>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.9rem", color: "#160c28" }}>
                        {q.title}
                      </strong>
                      <small style={{ display: "block", fontSize: "0.78rem", color: "#6b5e82", marginTop: "2px" }}>
                        {q.prompt}
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span
                      style={{
                        padding: "4px 11px",
                        borderRadius: "999px",
                        background: "#d1fae5",
                        color: "#047857",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                      }}
                    >
                      +{q.xp_reward} XP
                    </span>

                    {q.category && (
                      <span
                        style={{
                          padding: "4px 11px",
                          borderRadius: "999px",
                          background: "#ede9fe",
                          color: "#5b21b6",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                        }}
                      >
                        {q.category}
                      </span>
                    )}

                    <button
                      type="button"
                      title="Delete quest card"
                      onClick={() => handleDeleteQuest(q)}
                      style={{
                        width: "32px",
                        height: "32px",
                        padding: 0,
                        margin: 0,
                        borderRadius: "50%",
                        border: "1px solid #fee2e2",
                        background: "#fff5f5",
                        color: "#dc2626",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="cnt-card">
          <h3 style={{ margin: "0 0 14px", fontSize: "1.02rem", fontWeight: 800, color: "#160c28" }}>
            Community Reflections ({answers.length})
          </h3>

          {answers.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "#7c6d96" }}>
              No member quest answers submitted yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {answers.map((a) => {
                const uname = a.profile?.username || "Member";
                return (
                  <div
                    key={a.id}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "16px",
                      background: "#faf7ff",
                      border: "1px solid #ece3fa",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                      <div className="cnt-step-badge" style={{ width: "30px", height: "30px", fontSize: "0.72rem" }}>
                        {uname.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <strong style={{ fontSize: "0.85rem", color: "#160c28" }}>
                          {uname}
                        </strong>
                        {a.quest?.title && (
                          <span style={{ fontSize: "0.76rem", color: "#6d28d9", fontWeight: 600, marginLeft: "8px" }}>
                            · {a.quest.title}
                          </span>
                        )}
                      </div>
                    </div>
                    <p style={{ margin: 0, paddingLeft: "40px", fontSize: "0.84rem", color: "#3f2d5c", lineHeight: 1.45 }}>
                      {a.response_text}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}