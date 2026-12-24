// Client for the RPM backend. Set NEXT_PUBLIC_API_URL in .env.local if the API
// isn't on http://localhost:4000/api.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
export const STORE_URL = (process.env.NEXT_PUBLIC_STORE_URL || "http://localhost:3000").replace(/\/$/, "");

const TOKEN_KEY = "rpm-admin-token"; // separate from the shop's login

export function getToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

// On a live site the server may just be waking up (free hosting sleeps when idle).
const OFFLINE_MESSAGE = /localhost|127\.0\.0\.1/.test(API_URL)
  ? "Can't reach the backend. Is it running (npm run dev in the backend folder)?"
  : "Can't reach the server right now. If it was idle it may take up to a minute to wake up — please try again.";

export class ApiError extends Error {
  constructor(status, body) {
    super(
      body?.error?.message ||
        (status === 0 ? OFFLINE_MESSAGE : "Something went wrong.")
    );
    this.status = status;
    this.fields = body?.error?.fields || {};
    this.data = body?.error || {};
  }
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, null);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && token && typeof window !== "undefined") {
      window.dispatchEvent(new Event("rpm-admin:logout"));
    }
    throw new ApiError(res.status, data);
  }
  return data;
}

export async function uploadImage(file) {
  const headers = { Accept: "application/json", "Content-Type": file.type };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}/admin/uploads`, { method: "POST", headers, body: file });
  } catch {
    throw new ApiError(0, null);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Builds "?a=1&b=2" from an object, skipping empty values.
export function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}
