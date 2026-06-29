const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export function getToken() {
  return localStorage.getItem("ay_admin_token");
}

export function getUser() {
  return JSON.parse(localStorage.getItem("ay_admin_user") || "null");
}

export function setSession(session) {
  localStorage.setItem("ay_admin_token", session.token);
  localStorage.setItem("ay_admin_user", JSON.stringify(session.user));
}

export function clearSession() {
  localStorage.removeItem("ay_admin_token");
  localStorage.removeItem("ay_admin_user");
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export function imageUrl(url) {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_URL.replace("/api", "")}${url}`;
}
