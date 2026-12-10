// const RAW_BASE = (import.meta.env.VITE_API_URL || "https://eternia-backend-jk57.onrender.com/api").replace(/\/+$/, "");
const RAW_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
export async function api(path, options = {}) {
  const token = localStorage.getItem("access_token");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  // Avoid /api/api if both RAW_BASE and path include /api
  const url =
    RAW_BASE.endsWith("/api") && cleanPath.startsWith("/api/")
      ? `${RAW_BASE}${cleanPath.slice(4)}`
      : `${RAW_BASE}${cleanPath}`;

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