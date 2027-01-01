import { useCallback, useEffect, useState } from "react";
import MentorNavigation from "../components/MentorNavigation";
import { api } from "../api";
import "../style/MentorClinicPage.css";

const DEFAULT_CLINIC_SETTINGS = {
  is_enabled: true,
  start_time: "11:00",
  end_time: "14:00",
  slot_duration_minutes: 30,
};

export default function MentorClinicPage() {
  const [clinicSlots, setClinicSlots] = useState([]);
  const [clinicSettings, setClinicSettings] = useState(DEFAULT_CLINIC_SETTINGS);
  const [newSlotTime, setNewSlotTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [addingSlot, setAddingSlot] = useState(false);
  const [removingSlotId, setRemovingSlotId] = useState("");

  const loadClinicData = useCallback(async () => {
    try {
      const result = await api("/mentor/dashboard");
      setClinicSlots(result.clinicSlots || []);
      setClinicSettings(result.clinicSettings || DEFAULT_CLINIC_SETTINGS);
      setLoadError("");
    } catch (error) {
      setLoadError(error.message || "Unable to load Thursday Clinic.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchClinicData() {
      try {
        const result = await api("/mentor/dashboard");
        if (!active) return;
        setClinicSlots(result.clinicSlots || []);
        setClinicSettings(result.clinicSettings || DEFAULT_CLINIC_SETTINGS);
        setLoadError("");
      } catch (error) {
        if (active) setLoadError(error.message || "Unable to load Thursday Clinic.");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchClinicData();
    return () => {
      active = false;
    };
  }, []);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }

  async function handleAddSlot(event) {
    event.preventDefault();
    if (!newSlotTime) {
      notify("Choose a Thursday participant slot time.");
      return;
    }

    setAddingSlot(true);
    try {
      const result = await api("/mentor/clinic-slots", {
        method: "POST",
        body: JSON.stringify({ slotStart: new Date(newSlotTime).toISOString() }),
      });
      notify(result.message || "Clinic participant slot published.");
      setNewSlotTime("");
      await loadClinicData();
    } catch (error) {
      notify(error.message);
    } finally {
      setAddingSlot(false);
    }
  }

  async function handleDeleteSlot(slotId) {
    setRemovingSlotId(slotId);
    try {
      const result = await api(`/mentor/clinic-slots/${slotId}`, { method: "DELETE" });
      notify(result.message || "Clinic slot removed.");
      await loadClinicData();
    } catch (error) {
      notify(error.message);
    } finally {
      setRemovingSlotId("");
    }
  }

  return (
    <div className="mnt-clinic-page">
      <MentorNavigation />
      {toast && <div className="usr-toast">{toast}</div>}

      <main className="mnt-clinic-container">
        <header className="mnt-clinic-heading">
          <div className="mnt-clinic-eyebrow">EXPERT MANAGED PARTICIPANT SLOTS</div>
          <h1>Thursday Clinic</h1>
          <p>
            {clinicSettings.is_enabled
              ? `Publish free participant slots on Thursday between ${String(clinicSettings.start_time).slice(0, 5)} and ${String(clinicSettings.end_time).slice(0, 5)} IST. Each slot is ${clinicSettings.slot_duration_minutes} minutes; the first user to book gets the place.`
              : "Clinic bookings are paused by admin."}
          </p>
        </header>

        <section className="mnt-clinic-panel" aria-label="Manage clinic participant slots">
          <div className="mnt-clinic-panel-heading">
            <div>
              <span className="mnt-clinic-eyebrow">YOUR SCHEDULE</span>
              <h2>Participant slots</h2>
            </div>
            <span className="mnt-clinic-count">
              {clinicSlots.length} {clinicSlots.length === 1 ? "slot" : "slots"}
            </span>
          </div>

          {loadError && <p className="mnt-clinic-error" role="alert">{loadError}</p>}

          <form className="mnt-clinic-form" onSubmit={handleAddSlot}>
            <label htmlFor="clinic-slot-time">Choose a date and time</label>
            <div className="mnt-clinic-form-controls">
              <input
                id="clinic-slot-time"
                type="datetime-local"
                value={newSlotTime}
                onChange={(event) => setNewSlotTime(event.target.value)}
                required
              />
              <button type="submit" disabled={addingSlot || !clinicSettings.is_enabled}>
                {addingSlot ? "Publishing…" : "Publish participant slot"}
              </button>
            </div>
          </form>

          <div className="mnt-clinic-slots" aria-live="polite">
            {loading ? (
              <p className="mnt-clinic-empty">Loading clinic slots…</p>
            ) : clinicSlots.length === 0 ? (
              <p className="mnt-clinic-empty">
                No upcoming clinic participant slots. Publish a Thursday time to open a place for booking.
              </p>
            ) : (
              clinicSlots.map((slot) => (
                <article key={slot.id} className="mnt-clinic-slot">
                  <div>
                    <strong>
                      {new Date(slot.slot_start).toLocaleString([], {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </strong>
                    <span className={slot.is_booked ? "is-booked" : "is-open"}>
                      {slot.is_booked
                        ? `Reserved by ${slot.student?.username || "participant"}`
                        : "Open"}
                    </span>
                  </div>
                  {!slot.is_booked && (
                    <button
                      type="button"
                      className="mnt-clinic-remove"
                      onClick={() => handleDeleteSlot(slot.id)}
                      disabled={removingSlotId === slot.id}
                      aria-label="Remove clinic participant slot"
                    >
                      {removingSlotId === slot.id ? "Removing…" : "Remove"}
                    </button>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
