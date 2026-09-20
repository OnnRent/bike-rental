const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5050/api";

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    // A 401 on a request that carried a token means that token is missing,
    // invalid, or expired — not a login attempt gone wrong (those don't send
    // an Authorization header). Clear the stale session and bounce to login.
    const wasAuthenticatedRequest = Boolean(options.headers?.Authorization);
    if (res.status === 401 && wasAuthenticatedRequest) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    const error = new Error(body?.message || `Request failed: ${res.status}`);
    error.code = body?.code;
    error.status = res.status;
    error.body = body;
    throw error;
  }
  return body;
}

// For binary responses (PDFs, images) apiFetch's JSON parsing doesn't apply —
// this triggers a browser download of the response body under `filename`.
export async function apiDownload(path, filename, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers: { ...options.headers } });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(body?.message || `Request failed: ${res.status}`);
    error.code = body?.code;
    error.status = res.status;
    throw error;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
