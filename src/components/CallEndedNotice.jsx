import "../style/CallEndedNotice.css";

export default function CallEndedNotice({ participantName, onClose }) {
  return (
    <div className="call-ended-backdrop">
      <section
        className="call-ended-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="call-ended-title"
        aria-describedby="call-ended-description"
      >
        <div className="call-ended-icon" aria-hidden="true">×</div>
        <p className="call-ended-eyebrow">CALL ENDED</p>
        <h2 id="call-ended-title">{participantName} left the call</h2>
        <p id="call-ended-description">
          The audio and video connection has stopped.
        </p>
        <button type="button" onClick={onClose}>Close call</button>
      </section>
    </div>
  );
}
