import React from "react";
import { useAuth } from "../context/AuthContext";

export default function DayStreakBadge({ userOverride }) {
  const { user: authUser } = useAuth();
  const user = userOverride || authUser;

  const currentStreak = user?.current_streak ?? 0;
  const longestStreak = user?.longest_streak ?? 0;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        padding: "8px 14px",
        borderRadius: "14px",
        background: currentStreak > 0 ? "linear-gradient(135deg, #fff5eb, #ffe4cc)" : "#f4f1f8",
        border: currentStreak > 0 ? "1px solid #f97316" : "1px solid #e2daf0",
        color: "#1f1235",
      }}
      title={`Best streak: ${longestStreak} day(s)`}
    >
      <span style={{ fontSize: "1.35rem", lineHeight: 1 }}>
        {currentStreak > 0 ? "🔥" : "💤"}
      </span>
      <div style={{ lineHeight: 1.2 }}>
        <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "#9a3412" }}>
          {currentStreak} Day Streak
        </div>
        <div style={{ fontSize: "0.74rem", color: "#6b5e82" }}>
          Best: {longestStreak} {longestStreak === 1 ? "day" : "days"}
        </div>
      </div>
    </div>
  );
}