const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "https://eternia-backend-jk57.onrender.com/api";
const configuredApiBaseUrl = (import.meta.env.VITE_API_URL || "").trim();
const isLoopbackApiUrl =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(configuredApiBaseUrl);

export const API_BASE_URL = (
  import.meta.env.PROD && isLoopbackApiUrl
    ? DEFAULT_API_BASE_URL
    : configuredApiBaseUrl || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");
export const SOCKET_BASE_URL = API_BASE_URL.replace(/\/api$/, "");
export async function api(path, options = {}) {
  const token = localStorage.getItem("access_token");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  // Avoid /api/api if both API_BASE_URL and path include /api
  const url =
    API_BASE_URL.endsWith("/api") && cleanPath.startsWith("/api/")
      ? `${API_BASE_URL}${cleanPath.slice(4)}`
      : `${API_BASE_URL}${cleanPath}`;

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  if (token && token !== "undefined" && token !== "null") {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: `404 Not Found -> ${reqMethod(options)} ${url}` };
  }

  if (res.status === 401) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    throw new Error(data.message || "Invalid or expired session.");
  }

  if (!res.ok) {
    throw new Error(data.message || `HTTP ${res.status} on ${url}`);
  }

  return data;
}

function reqMethod(options) {
  return (options.method || "GET").toUpperCase();
}
