import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { api } from "../api";

const AuthContext = createContext(null);

function normalizeUser(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    publicId: raw.publicId || raw.public_id,
    username: raw.username,
    fullName: raw.fullName || raw.full_name || raw.username,
    role: raw.role,
    registrationType: raw.registrationType || raw.registration_type,
    specialty: raw.specialty || "",
    bio: raw.bio || "",
    experienceYears: raw.experienceYears ?? raw.experience_years ?? 0,
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    profilePhotoUrl: raw.profilePhotoUrl || raw.profile_photo_url || "",
    mustChangePassword:
      raw.mustChangePassword ?? raw.must_change_password ?? false
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token || token === "undefined" || token === "null") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      setLoading(false);
      return;
    }

    api("/auth/me")
      .then(({ user }) => setUser(normalizeUser(user)))
      .catch(() => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const result = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });

    const accessToken = result.access_token || result.token;
    const refreshToken = result.refresh_token || result.refreshToken;

    if (accessToken) localStorage.setItem("access_token", accessToken);
    if (refreshToken) localStorage.setItem("refresh_token", refreshToken);

    const normalized = normalizeUser(result.user);
    setUser(normalized);
    return normalized;
  }

  function markPasswordChanged() {
    setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
  }

  function updateUserProfile(profile) {
    setUser((prev) => (prev ? { ...prev, ...normalizeUser({ ...prev, ...profile }) } : prev));
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, markPasswordChanged, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);