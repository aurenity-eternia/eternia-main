import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock3, UserRound, RefreshCw } from "lucide-react";
import { api } from "../../api";

function clinicDate(value) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function ThursdayClinicTab({ sessions = [], onRefresh, onOpenSession, notify }) {
  const [slots, setSlots] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState(null);

  const loadSlots = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api("/user/thursday-clinic/slots");
      setSlots(result.slots || []);
      setSettings(result.settings || null);
    } catch (error) {
      notify?.(error.message || "Could not load clinic slots.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void loadSlots(); }, [loadSlots]);

  async function bookSlot(slot) {
    setBookingId(slot.id);
    try {
      const result = await api("/user/thursday-clinic/book", {
        method: "POST",
        body: JSON.stringify({ slotId: slot.id }),
      });
      notify?.(result.message || "Thursday Clinic slot reserved.");
      await Promise.all([loadSlots(), onRefresh?.()]);
    } catch (error) {
      notify?.(error.message || "Could not reserve this slot.");
      await loadSlots();
    } finally {
      setBookingId(null);
    }
  }

  const clinicSessions = sessions.filter((session) => session.session_type === "THURSDAY_CLINIC");
  const activeBooking = clinicSessions.find((session) => ["PENDING", "APPROVED", "ACTIVE"].includes(session.status));

  return (
    <section className="usr-section" style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div style={{ borderRadius: 22, padding: "clamp(20px, 4vw, 34px)", background: "linear-gradient(135deg, #fff, #f4ecff)", border: "1px solid #e8ddf5", boxShadow: "0 12px 38px rgba(36,7,77,.07)" }}>
        <div className="usr-kicker">FREE EXPERT SUPPORT</div>
        <h1 style={{ margin: "7px 0", color: "#24074d", fontSize: "clamp(1.7rem, 4vw, 2.3rem)" }}>Thursday Clinic</h1>
        <p className="usr-sub" style={{ maxWidth: 680, margin: 0 }}>Book a free one-to-one session with an expert. Places are reserved first come, first served and the expert confirms your booking.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 999, padding: "8px 12px", background: "#fff", color: "#43256b", fontWeight: 700, fontSize: ".82rem" }}><CalendarDays size={16} /> Every Thursday</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 999, padding: "8px 12px", background: "#fff", color: "#43256b", fontWeight: 700, fontSize: ".82rem" }}><Clock3 size={16} /> {settings ? `${settings.start_time.slice(0, 5)}–${settings.end_time.slice(0, 5)} IST` : "11:00 AM–2:00 PM IST"}</span>
          <span style={{ borderRadius: 999, padding: "8px 12px", background: "#dcfce7", color: "#166534", fontWeight: 800, fontSize: ".82rem" }}>Free</span>
        </div>
      </div>

      {activeBooking && (
        <div style={{ marginTop: 18, padding: 16, borderRadius: 16, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534" }}>
          <strong>Your clinic booking: {activeBooking.status}</strong>
          <div style={{ marginTop: 4, fontSize: ".88rem" }}>{activeBooking.scheduled_at ? clinicDate(activeBooking.scheduled_at) : "The expert will confirm your slot."}</div>
          {activeBooking.status === "APPROVED" && <button type="button" className="usr-btn-primary" onClick={onOpenSession} style={{ marginTop: 12 }}>Open session and join</button>}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, margin: "24px 0 12px" }}>
        <div>
          <h2 style={{ margin: 0, color: "#24074d", fontSize: "1.25rem" }}>Available participant slots</h2>
          <p className="usr-sub" style={{ margin: "5px 0 0" }}>An open slot is reserved as soon as you book it.</p>
        </div>
        <button type="button" className="usr-btn-soft" onClick={() => void loadSlots()} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><RefreshCw size={15} /> Refresh</button>
      </div>

      {!settings?.is_enabled ? (
        <div style={{ padding: 22, borderRadius: 16, background: "#fff7ed", color: "#9a3412" }}>Thursday Clinic bookings are temporarily paused by the admin.</div>
      ) : loading ? (
        <div style={{ padding: 22, borderRadius: 16, background: "#fff", color: "#756686" }}>Loading available slots…</div>
      ) : slots.length === 0 ? (
        <div style={{ padding: 22, borderRadius: 16, background: "#fff", border: "1px solid #eee6f8", color: "#756686" }}>No participant slots are open yet. Please check again soon.</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 270px), 1fr))", gap: 12 }}>
          {slots.map((slot) => (
            <article key={slot.id} style={{ padding: 17, borderRadius: 17, background: "#fff", border: "1px solid #e9dff4", boxShadow: "0 5px 16px rgba(36,7,77,.04)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#24074d", fontWeight: 800 }}><CalendarDays size={17} /> {clinicDate(slot.slot_start)}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 9, color: "#756686", fontSize: ".88rem" }}><UserRound size={16} /> {slot.expert?.full_name || slot.expert?.username || "Clinic expert"}</div>
              <button type="button" className="usr-btn-primary" disabled={Boolean(bookingId) || Boolean(activeBooking)} onClick={() => void bookSlot(slot)} style={{ width: "100%", marginTop: 15 }}>
                {bookingId === slot.id ? "Reserving…" : activeBooking ? "You already have a booking" : "Book free slot"}
              </button>
            </article>
          ))}
        </div>
      )}

      {clinicSessions.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h2 style={{ margin: "0 0 12px", color: "#24074d", fontSize: "1.2rem" }}>Your clinic history</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {clinicSessions.map((session) => (
              <div key={session.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, background: "#fff", border: "1px solid #eee6f8" }}>
                <span style={{ color: "#5f526e", fontSize: ".86rem" }}>{session.scheduled_at ? clinicDate(session.scheduled_at) : "Date unavailable"}</span>
                <strong style={{ color: session.status === "CANCELLED" ? "#b91c1c" : "#4c1d95", fontSize: ".78rem" }}>{session.status}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
