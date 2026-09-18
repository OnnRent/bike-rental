const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5050/api";

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(body?.message || `Request failed: ${res.status}`);
    error.code = body?.code;
    error.status = res.status;
    error.body = body;
    throw error;
  }
  return body;
}
