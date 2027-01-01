import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import ProfileAvatar from "./ProfileAvatar";
import "../style/ProfileMenu.css";

const SKILL_OPTIONS = [
  "Active Listening",
  "Anxiety Support",
  "Career Guidance",
  "CBT",
  "Communication",
  "Conflict Resolution",
  "Crisis Support",
  "Depression Support",
  "Emotional Wellness",
  "Family Support",
  "Grief Support",
  "Mindfulness",
  "Motivational Interviewing",
  "Relationships",
  "Stress Management",
];

const SECTION_META = {
  profile: {
    label: "Profile",
    hint: "Identity & bio",
    icon: UserRound,
  },
  account: {
    label: "Account",
    hint: "Password & access",
    icon: KeyRound,
  },
  recovery: {
    label: "Recovery",
    hint: "3 security checks",
    icon: ShieldCheck,
  },
};

export default function ProfileMenu({
  onAccount,
  onProfileUpdated,
  buttonStyle,
  standalone = false,
}) {
  const { user, logout, updateUserProfile } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(standalone);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("profile");
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [recoveryConfigured, setRecoveryConfigured] = useState(false);
  const [recoveryQuestions, setRecoveryQuestions] = useState([]);
  const [recoveryAnswers, setRecoveryAnswers] = useState([
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
  ]);
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const menuRef = useRef(null);
  const photoInputRef = useRef(null);
  const photoPreviewRef = useRef(null);
  const isProvider = ["MENTOR", "PEER", "PEER_TO_PEER", "BLACKBOX_MENTOR"].includes(
    String(user?.role || "").toUpperCase()
  );
  const [draft, setDraft] = useState(() => ({
    fullName: user?.fullName || user?.username || "",
    profilePhotoUrl: user?.profilePhotoUrl || "",
    specialty: user?.specialty || "",
    experienceYears: Number(user?.experienceYears) || 0,
    bio: user?.bio || "",
    skills: user?.skills || [],
  }));
  const skillOptions = [...new Set([...SKILL_OPTIONS, ...draft.skills])];
  const isBusy = saving || accountBusy || recoverySaving;

  useEffect(() => {
    if (!menuOpen) return undefined;
    function closeOutside(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!editorOpen || standalone) return undefined;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !isBusy) setEditorOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [editorOpen, standalone, isBusy]);

  useEffect(
    () => () => {
      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    },
    []
  );

  function handlePhotoChange(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be 5 MB or smaller.");
      return;
    }

    if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    const previewUrl = URL.createObjectURL(file);
    photoPreviewRef.current = previewUrl;
    setPhotoFile(file);
    setPhotoPreview(previewUrl);
    setError("");
  }

  function clearPendingPhoto() {
    if (photoPreviewRef.current) {
      URL.revokeObjectURL(photoPreviewRef.current);
      photoPreviewRef.current = null;
    }
    setPhotoFile(null);
    setPhotoPreview("");
  }

  function closeEditor() {
    if (standalone) {
      navigate("/", { replace: true });
      return;
    }
    setEditorOpen(false);
  }

  async function openRecoverySection() {
    setActiveSection("recovery");
    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);
    try {
      const [available, saved] = await Promise.all([
        api("/auth/recovery-questions"),
        api("/auth/recovery-questions/me"),
      ]);
      setRecoveryQuestions(available.questions || []);
      setRecoveryConfigured(Boolean(saved.configured));
      const selected = saved.selectedQuestions || [];
      setRecoveryAnswers(
        Array.from({ length: 3 }, (_, index) => ({
          questionId: selected[index]?.questionId ? String(selected[index].questionId) : "",
          answer: "",
        }))
      );
    } catch (loadError) {
      setRecoveryError(loadError.message || "Could not load recovery questions.");
    } finally {
      setRecoveryLoading(false);
    }
  }

  function toggleSkill(skill) {
    setDraft((current) => {
      const selected = current.skills.includes(skill)
        ? current.skills.filter((item) => item !== skill)
        : current.skills.length < 5
          ? [...current.skills, skill]
          : current.skills;
      return { ...current, skills: selected };
    });
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const body = { fullName: draft.fullName };
    if (isProvider) {
      body.specialty = draft.specialty;
      body.experienceYears = Number(draft.experienceYears);
      body.bio = draft.bio;
      body.skills = draft.skills;
    }
    try {
      let requestBody = JSON.stringify(body);
      if (photoFile) {
        const formData = new FormData();
        Object.entries(body).forEach(([key, value]) => {
          formData.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
        });
        formData.append("profilePhoto", photoFile);
        requestBody = formData;
      }
      const result = await api("/auth/profile", {
        method: "PATCH",
        body: requestBody,
      });
      updateUserProfile(result.profile);
      onProfileUpdated?.(result.profile);
      setDraft((current) => ({
        ...current,
        profilePhotoUrl: result.profile.profile_photo_url || current.profilePhotoUrl,
      }));
      clearPendingPhoto();
      if (!standalone) setEditorOpen(false);
    } catch (saveError) {
      setError(saveError.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setAccountError("");
    setAccountMessage("");
    if (newPassword.length < 8) {
      setAccountError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAccountError("New passwords do not match.");
      return;
    }
    setAccountBusy(true);
    try {
      const result = await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setAccountMessage(result.message || "Password changed successfully.");
    } catch (changeError) {
      setAccountError(changeError.message || "Could not change your password.");
    } finally {
      setAccountBusy(false);
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    if (!window.confirm("Delete your Eternia account permanently? This cannot be undone.")) return;
    setAccountBusy(true);
    setAccountError("");
    try {
      await api("/auth/account", {
        method: "DELETE",
        body: JSON.stringify({ currentPassword: deletePassword }),
      });
      logout();
    } catch (deleteError) {
      setAccountError(deleteError.message || "Could not delete your account.");
      setAccountBusy(false);
    }
  }

  async function saveRecoveryAnswers(event) {
    event.preventDefault();
    setRecoveryError("");
    setRecoveryMessage("");
    if (recoveryAnswers.some((item) => !item.questionId || !item.answer.trim())) {
      setRecoveryError("Choose three questions and enter an answer for each.");
      return;
    }
    setRecoverySaving(true);
    try {
      const result = await api("/auth/recovery-questions/me", {
        method: "PUT",
        body: JSON.stringify({
          answers: recoveryAnswers.map((item) => ({
            questionId: Number(item.questionId),
            answer: item.answer.trim(),
          })),
        }),
      });
      setRecoveryAnswers((items) => items.map((item) => ({ ...item, answer: "" })));
      setRecoveryConfigured(true);
      setRecoveryMessage(result.message || "Recovery questions saved.");
    } catch (saveError) {
      setRecoveryError(saveError.message || "Could not save your recovery questions.");
    } finally {
      setRecoverySaving(false);
    }
  }

  const displayName = user?.fullName || user?.username || "Your profile";
  const roleLabel = String(user?.role || "").replace(/_/g, " ") || "Member";

  return (
    <>
      {!standalone && (
        <div ref={menuRef} className="pme-trigger-wrap">
          <button
            type="button"
            className="pme-trigger-btn"
            style={buttonStyle}
            onClick={() => setMenuOpen((open) => !open)}
            title="Open profile menu"
            aria-label="Open profile menu"
            aria-expanded={menuOpen}
          >
            <ProfileAvatar user={user} className="pme-nav-avatar" size={34} />
            <span className="pme-trigger-caret" aria-hidden="true">
              <ChevronDown size={13} />
            </span>
          </button>

          {menuOpen && (
            <div className="pme-popover" role="menu">
              <div className="pme-popover-head">
                <ProfileAvatar user={user} className="pme-popover-avatar" size={40} />
                <div className="pme-popover-meta">
                  <strong>{displayName}</strong>
                  <span>{roleLabel}</span>
                </div>
              </div>
              <div className="pme-popover-actions">
                <button
                  type="button"
                  role="menuitem"
                  className="pme-popover-item"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/profile");
                  }}
                >
                  <UserRound size={16} />
                  <span>Edit profile</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pme-popover-item pme-popover-item--danger"
                  onClick={logout}
                >
                  <LogOut size={16} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {editorOpen && (
        <div
          className={`pme-backdrop ${standalone ? "pme-backdrop-standalone" : ""}`}
          role="presentation"
          onMouseDown={(event) => {
            if (!standalone && event.target === event.currentTarget && !isBusy) {
              closeEditor();
            }
          }}
        >
          <section
            className="pme-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-editor-title"
          >
            <header className="pme-header">
              <div className="pme-header-identity">
                <div className="pme-header-avatar-frame">
                  <ProfileAvatar
                    user={user}
                    src={photoPreview || draft.profilePhotoUrl}
                    className="pme-header-avatar"
                    size={62}
                  />
                  <span className="pme-role-chip">{roleLabel}</span>
                </div>
                <div className="pme-header-copy">
                  <span className="pme-kicker">Eternia Sanctuary Account</span>
                  <h2 id="profile-editor-title">{displayName}</h2>
                  <p>Update your public details, security credentials, and recovery checks.</p>
                </div>
              </div>
              <button
                type="button"
                className="pme-close"
                onClick={closeEditor}
                disabled={isBusy}
                aria-label="Close profile editor"
              >
                <X size={18} />
              </button>
            </header>

            <div className="pme-body">
              <nav className="pme-rail" aria-label="Profile settings">
                {(["profile", "account", "recovery"]).map((key) => {
                  const meta = SECTION_META[key];
                  const Icon = meta.icon;
                  const active = activeSection === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`pme-rail-btn ${active ? "is-active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        if (key === "recovery") {
                          void openRecoverySection();
                        } else if (key === "account") {
                          setActiveSection("account");
                          setAccountError("");
                          setAccountMessage("");
                        } else {
                          setActiveSection("profile");
                        }
                      }}
                    >
                      <span className="pme-rail-icon">
                        <Icon size={17} />
                      </span>
                      <span className="pme-rail-text">
                        <strong>{meta.label}</strong>
                        <small>{meta.hint}</small>
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="pme-content">
                {activeSection === "profile" && (
                  <form id="pme-profile-form" className="pme-panel" onSubmit={saveProfile}>
                    <div className="pme-section-heading">
                      <div>
                        <h3>Profile details</h3>
                        <p>Control how your name, photo, and guidance appear across Eternia.</p>
                      </div>
                    </div>

                    {error && (
                      <div className="pme-alert pme-alert--error" role="alert">
                        {error}
                      </div>
                    )}

                    <div className="pme-card pme-photo-card">
                      <ProfileAvatar
                        user={user}
                        src={photoPreview || draft.profilePhotoUrl}
                        className="pme-photo-preview"
                        size={76}
                      />
                      <div className="pme-photo-copy">
                        <strong>Profile photo</strong>
                        <p>JPG, PNG, or WebP · Max 5 MB</p>
                        <div className="pme-photo-actions">
                          <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handlePhotoChange}
                            hidden
                          />
                          <button
                            type="button"
                            className="pme-button secondary sm"
                            onClick={() => photoInputRef.current?.click()}
                            disabled={saving}
                          >
                            <Camera size={15} />
                            <span>{photoFile ? "Replace photo" : "Upload photo"}</span>
                          </button>
                          {photoFile && (
                            <button
                              type="button"
                              className="pme-text-btn"
                              onClick={clearPendingPhoto}
                              disabled={saving}
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        {photoFile && (
                          <span className="pme-photo-filename">Selected: {photoFile.name}</span>
                        )}
                      </div>
                    </div>

                    <div className="pme-field-grid">
                      <label className="pme-field pme-field--full">
                        <span>Display name</span>
                        <input
                          required
                          maxLength={100}
                          value={draft.fullName}
                          onChange={(event) =>
                            setDraft({ ...draft, fullName: event.target.value })
                          }
                          placeholder="How should people see you?"
                        />
                      </label>

                      {isProvider && (
                        <>
                          <label className="pme-field">
                            <span>Specialty</span>
                            <input
                              maxLength={120}
                              value={draft.specialty}
                              onChange={(event) =>
                                setDraft({ ...draft, specialty: event.target.value })
                              }
                              placeholder="e.g. Anxiety and stress support"
                            />
                          </label>
                          <label className="pme-field">
                            <span>Years of experience</span>
                            <input
                              type="number"
                              min={0}
                              max={60}
                              step={1}
                              value={draft.experienceYears}
                              onChange={(event) =>
                                setDraft({ ...draft, experienceYears: event.target.value })
                              }
                            />
                          </label>
                        </>
                      )}
                    </div>

                    {isProvider && (
                      <div className="pme-card">
                        <fieldset className="pme-skill-field">
                          <legend>
                            <Sparkles size={14} />
                            <span>Focus areas</span>
                            <em>{draft.skills.length} / 5 selected</em>
                          </legend>
                          <div className="pme-skill-list">
                            {skillOptions.map((skill) => {
                              const selected = draft.skills.includes(skill);
                              return (
                                <button
                                  key={skill}
                                  type="button"
                                  className="pme-skill-chip"
                                  aria-pressed={selected}
                                  onClick={() => toggleSkill(skill)}
                                  disabled={!selected && draft.skills.length >= 5}
                                >
                                  {selected && <Check size={13} />}
                                  <span>{skill}</span>
                                </button>
                              );
                            })}
                          </div>
                        </fieldset>

                        <label className="pme-field">
                          <span>About you</span>
                          <textarea
                            rows={4}
                            maxLength={2000}
                            value={draft.bio}
                            onChange={(event) =>
                              setDraft({ ...draft, bio: event.target.value })
                            }
                            placeholder="Share your approach, session style, or background..."
                          />
                        </label>
                      </div>
                    )}

                    <div className="pme-footer-bar">
                      <button
                        type="button"
                        className="pme-button secondary"
                        onClick={closeEditor}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="pme-button primary"
                        disabled={saving}
                      >
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                )}

                {activeSection === "account" && (
                  <div className="pme-panel">
                    <div className="pme-account-summary">
                      <span className="pme-account-icon">
                        <KeyRound size={19} />
                      </span>
                      <div>
                        <strong>{displayName}</strong>
                        <small>
                          @{user?.username} · {roleLabel}
                        </small>
                      </div>
                    </div>

                    <form className="pme-card" onSubmit={changePassword}>
                      <div className="pme-section-heading">
                        <div>
                          <h3>Change password</h3>
                          <p>Use at least 8 characters with a mix you haven&apos;t used here.</p>
                        </div>
                      </div>
                      {!user?.mustChangePassword && (
                        <label className="pme-field">
                          <span>Current password</span>
                          <input
                            type="password"
                            autoComplete="current-password"
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            required
                          />
                        </label>
                      )}
                      <div className="pme-field-grid">
                        <label className="pme-field">
                          <span>New password</span>
                          <input
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            required
                          />
                        </label>
                        <label className="pme-field">
                          <span>Confirm new password</span>
                          <input
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            required
                          />
                        </label>
                      </div>
                      {accountError && (
                        <div className="pme-alert pme-alert--error" role="alert">
                          {accountError}
                        </div>
                      )}
                      {accountMessage && (
                        <div className="pme-alert pme-alert--success" role="status">
                          {accountMessage}
                        </div>
                      )}
                      <div className="pme-actions">
                        <button type="submit" className="pme-button primary" disabled={accountBusy}>
                          {accountBusy ? "Updating…" : "Update password"}
                        </button>
                      </div>
                    </form>

                    {onAccount && (
                      <button
                        type="button"
                        className="pme-history-link"
                        onClick={() => {
                          setEditorOpen(false);
                          onAccount();
                        }}
                      >
                        View session history and account details →
                      </button>
                    )}

                    {String(user?.role || "").toUpperCase() === "USER" && (
                      <form className="pme-card pme-danger-card" onSubmit={deleteAccount}>
                        <div className="pme-section-heading">
                          <div>
                            <h3>
                              <Trash2 size={16} />
                              <span>Delete account</span>
                            </h3>
                            <p>Permanently removes your Eternia profile and saved history.</p>
                          </div>
                        </div>
                        <label className="pme-field">
                          <span>Confirm with your current password</span>
                          <input
                            type="password"
                            autoComplete="current-password"
                            value={deletePassword}
                            onChange={(event) => setDeletePassword(event.target.value)}
                            required
                          />
                        </label>
                        <div className="pme-actions">
                          <button type="submit" className="pme-button danger" disabled={accountBusy}>
                            {accountBusy ? "Deleting…" : "Delete account"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {activeSection === "recovery" && (
                  <div className="pme-panel">
                    <div className="pme-section-heading">
                      <div>
                        <h3>Recovery questions</h3>
                        <p>Verify ownership if you ever lose access to your password.</p>
                      </div>
                      <span className={`pme-status ${recoveryConfigured ? "configured" : ""}`}>
                        {recoveryConfigured ? "Configured" : "Not set up"}
                      </span>
                    </div>

                    {recoveryLoading ? (
                      <div className="pme-card">
                        <p className="pme-muted">Loading your recovery settings…</p>
                      </div>
                    ) : (
                      <form className="pme-recovery-form" onSubmit={saveRecoveryAnswers}>
                        <p className="pme-recovery-note">
                          {recoveryConfigured
                            ? "Saved answers stay encrypted and hidden. Enter all three to replace them."
                            : "Choose three distinct questions and keep your answers memorable."}
                        </p>
                        {recoveryAnswers.map((item, index) => {
                          const selectedIds = recoveryAnswers
                            .filter((_, selectedIndex) => selectedIndex !== index)
                            .map((answer) => String(answer.questionId));
                          const eligibleQuestions = recoveryQuestions.filter(
                            (question) =>
                              String(question.id) === String(item.questionId) ||
                              !selectedIds.includes(String(question.id))
                          );
                          return (
                            <div className="pme-question-card" key={`recovery-question-${index}`}>
                              <span className="pme-question-number">Question 0{index + 1}</span>
                              <label className="pme-field">
                                <span>Security question</span>
                                <select
                                  value={item.questionId}
                                  onChange={(event) =>
                                    setRecoveryAnswers((items) =>
                                      items.map((answer, answerIndex) =>
                                        answerIndex === index
                                          ? { ...answer, questionId: event.target.value }
                                          : answer
                                      )
                                    )
                                  }
                                  required
                                >
                                  <option value="">Choose a question</option>
                                  {eligibleQuestions.map((question) => (
                                    <option key={question.id} value={question.id}>
                                      {question.question_text}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="pme-field">
                                <span>Your answer</span>
                                <input
                                  value={item.answer}
                                  onChange={(event) =>
                                    setRecoveryAnswers((items) =>
                                      items.map((answer, answerIndex) =>
                                        answerIndex === index
                                          ? { ...answer, answer: event.target.value }
                                          : answer
                                      )
                                    )
                                  }
                                  autoComplete="off"
                                  maxLength={255}
                                  placeholder="Type your answer"
                                  required
                                />
                              </label>
                            </div>
                          );
                        })}
                        {recoveryError && (
                          <div className="pme-alert pme-alert--error" role="alert">
                            {recoveryError}
                          </div>
                        )}
                        {recoveryMessage && (
                          <div className="pme-alert pme-alert--success" role="status">
                            {recoveryMessage}
                          </div>
                        )}
                        <div className="pme-footer-bar">
                          <button
                            type="submit"
                            className="pme-button primary"
                            disabled={recoverySaving || recoveryLoading}
                          >
                            {recoverySaving ? "Saving…" : "Save recovery settings"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}