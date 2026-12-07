import React from 'react';
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";

const labels = {
  USER: "User Dashboard", SPOC: "SPOC Dashboard", MENTOR: "Mentor Dashboard",
  ADMIN: "Admin Dashboard", PEER_TO_PEER: "Peer-to-Peer Dashboard",
  BLACKBOX_MENTOR: "Blackbox Mentor Dashboard"
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [role, setRole] = useState("MENTOR");
  const [username, setUsername] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [spocName, setSpocName] = useState("");
  const [institution, setInstitution] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function createAccount(e) {
    e.preventDefault(); setError(""); setResult("");
    try {
      const r = await api("/admin/accounts", { method: "POST", body: JSON.stringify({ username, role, temporaryPassword }) });
      setResult(`Created ${r.user.public_id} for ${r.user.username}. Share a secure password setup process with them.`);
      setUsername(""); setTemporaryPassword("");
    } catch (e) { setError(e.message); }
  }

  async function createSpoc(e) {
    e.preventDefault(); setError(""); setResult("");
    try {
      const r = await api("/admin/spocs", { method: "POST", body: JSON.stringify({ name: spocName, institution }) });
      setResult(`SPOC created. Code: ${r.code} | QR token: ${r.qrToken}. Save these now; they are shown only once.`);
      setSpocName(""); setInstitution("");
    } catch (e) { setError(e.message); }
  }

  return <main className="dashboard">
    <header className="topbar"><div><div className="eyebrow">AUTHENTICATED AREA</div><h2>{labels[user?.role] || "Dashboard"}</h2></div><button className="secondary" onClick={logout}>Logout</button></header>
    <section className="panel">
      <h3>Welcome, {user?.username}</h3>
      <p className="muted">Public ID: <strong>{user?.publicId}</strong></p>
      <p className="muted">Role: <strong>{user?.role}</strong></p>
    </section>
    {user?.role === "ADMIN" && <>
      <section className="panel">
        <h3>Create role account</h3>
        <form onSubmit={createAccount}>
          <div className="form-grid">
            <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} required /></label>
            <label>Role<select value={role} onChange={e=>setRole(e.target.value)}>{["SPOC","MENTOR","ADMIN","PEER_TO_PEER","BLACKBOX_MENTOR"].map(x=><option key={x}>{x}</option>)}</select></label>
            <label>Temporary password<input type="password" minLength="12" value={temporaryPassword} onChange={e=>setTemporaryPassword(e.target.value)} required /></label>
          </div>
          <button>Create account</button>
        </form>
      </section>
      <section className="panel">
        <h3>Create SPOC registration code and QR token</h3>
        <form onSubmit={createSpoc}>
          <label>SPOC name<input value={spocName} onChange={e=>setSpocName(e.target.value)} required /></label>
          <label>Institution<input value={institution} onChange={e=>setInstitution(e.target.value)} /></label>
          <button>Create SPOC</button>
        </form>
      </section>
    </>}
    {error && <p className="error">{error}</p>}
    {result && <p className="success break">{result}</p>}
  </main>;
}
