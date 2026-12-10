import React, { useEffect, useState } from "react";
import { api } from "../../api";

export default function SelfHelpTab({ quests, completedIds, onRefresh, notify }) {
  const [entries, setEntries] = useState([]);
  const [mood, setMood] = useState("Calm");
  const [note, setNote] = useState("");

  useEffect(() => {
    api("/user/journal")
      .then((res) => setEntries(res.entries || []))
      .catch(() => {});
  }, []);

  return (
    <div className="usr-section">
      <div className="usr-header">
        <div>
          <div className="usr-kicker">DAILY ENGAGEMENT</div>
          {/* <h1>Self-Help &amp; Quests</h1> */}
          <p className="usr-sub">Complete daily wellbeing quests to earn ECC credits and reflect privately.</p>
        </div>
      </div>

      <div className="usr-grid-2">
        <div className="usr-card">
          <h3>Daily Wellbeing Quests</h3>
          {quests.map((q) => {
            const done = completedIds.includes(q.id);
            return (
              <div key={q.id} className="usr-list-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{q.title}</strong>
                  <small style={{ display: "block", color: "#6b5e82" }}>{q.prompt}</small>
                </div>
                <button
                  className={done ? "usr-btn-soft" : "usr-btn-primary"}
                  disabled={done}
                  onClick={async () => {
                    await api("/user/quests/complete", {
                      method: "POST",
                      body: JSON.stringify({ questId: q.id }),
                    });
                    notify(`Completed! +${q.xp_reward} ECC & XP earned`);
                    onRefresh();
                  }}
                >
                  {done ? "✓ Done" : `+${q.xp_reward} XP`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="usr-card">
          <h3>Private Reflection Journal</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await api("/user/journal", {
                method: "POST",
                body: JSON.stringify({ mood_label: mood, entry_text: note }),
              });
              setEntries([res.entry, ...entries]);
              setNote("");
              notify("Reflection saved");
            }}
          >
            <select className="usr-input" value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="Calm">Mood: Calm</option>
              <option value="Grateful">Mood: Grateful</option>
              <option value="Anxious">Mood: Anxious</option>
              <option value="Overwhelmed">Mood: Overwhelmed</option>
              <option value="Hopeful">Mood: Hopeful</option>
            </select>
            <textarea
              className="usr-input"
              rows={3}
              placeholder="Write a private thought or gratitude note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
            />
            <button className="usr-btn-primary" type="submit" style={{ width: "100%" }}>
              Save Entry
            </button>
          </form>

          <div style={{ marginTop: "1rem" }}>
            {entries.map((entry) => (
              <div key={entry.id} className="usr-list-row">
                <div style={{ width: "100%", minWidth: 0 }}>
                  <strong>{entry.mood_label}</strong>
                  <p style={{ margin: "0.2rem 0", fontSize: "0.9rem", wordBreak: "break-word" }}>
                    {entry.entry_text}
                  </p>
                  <small style={{ color: "#7c6d96" }}>
                    {new Date(entry.created_at).toLocaleString()}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}