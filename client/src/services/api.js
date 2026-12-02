let csrfCache = null;

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

export async function ensureCsrfToken() {
  const existing = readCookie("ms_csrf") || csrfCache;
  if (existing) {
    csrfCache = existing;
    return existing;
  }
  const res = await fetch("/api/auth/csrf", { credentials: "include" });
  const data = await res.json();
  csrfCache = data.csrfToken || readCookie("ms_csrf");
  return csrfCache;
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isMutating = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers(options.headers || {});

  if (isMutating) {
    const token = await ensureCsrfToken();
    if (token) headers.set("X-CSRF-Token", token);
  }

  let body = options.body;
  if (body && !(body instanceof FormData) && typeof body !== "string") {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  let res = await fetch(path, {
    ...options,
    method,
    headers,
    body,
    credentials: "include",
  });

  // If CSRF token rotated/expired, refresh once and retry
  if (res.status === 403 && isMutating) {
    const copy = res.clone();
    const errBody = await copy.json().catch(() => ({}));
    if (errBody?.code === "CSRF_MISSING" || errBody?.code === "CSRF_INVALID") {
      csrfCache = null;
      const fresh = await ensureCsrfToken();
      if (fresh) headers.set("X-CSRF-Token", fresh);
      res = await fetch(path, { ...options, method, headers, body, credentials: "include" });
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    err.details = data.details;
    throw err;
  }
  return data;
}
