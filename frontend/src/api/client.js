export const API = import.meta.env.VITE_API_URL
  ?? (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");

// Public service: an anonymous, server-signed guest token kept in this browser.
const GUEST_KEY = "nexus_guest_token";

function applyGuestHeader(headers) {
  const guest = window.localStorage.getItem(GUEST_KEY);
  if (guest) headers.set("X-NEXUS-Guest", guest);
}

export async function ensureGuestSession({ renew = false } = {}) {
  if (!renew && window.localStorage.getItem(GUEST_KEY)) return;
  window.localStorage.removeItem(GUEST_KEY);
  const response = await fetch(`${API}/api/public/session`, { method: "POST" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || `Unable to start a guest session (${response.status})`);
  window.localStorage.setItem(GUEST_KEY, data.guest_token);
}
export async function requestJson(path, options) {
  const headers = new Headers(options?.headers);
  const accessToken = window.sessionStorage.getItem("nexus_access_token");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  applyGuestHeader(headers);
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    throw new Error(data?.detail || data?.message || `Request failed (${response.status})`);
  }

  return data;
}
export async function streamJsonEvents(path, onEvent) {
  const headers = new Headers({ Accept: "text/event-stream" });
  const accessToken = window.sessionStorage.getItem("nexus_access_token");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  applyGuestHeader(headers);
  const response = await fetch(`${API}${path}`, { headers, cache: "no-store" });
  if (!response.ok || !response.body) {
    let detail = `Stream failed (${response.status})`;
    try { detail = (await response.json()).detail || detail; } catch { /* stream error */ }
    throw new Error(detail);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() || "";
    for (const frame of frames) {
      const data = frame.split(/\r?\n/).filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("\n");
      if (data) onEvent(JSON.parse(data));
    }
    if (done) break;
  }
}
export async function streamChat(body, { onEvent, signal }) {
  const headers = new Headers({ "Content-Type": "application/json", Accept: "text/event-stream" });
  const accessToken = window.sessionStorage.getItem("nexus_access_token");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  applyGuestHeader(headers);
  const response = await fetch(`${API}/api/chat/stream`, {
    method: "POST", headers, body: JSON.stringify(body), signal, cache: "no-store",
  });
  if (!response.ok || !response.body) {
    let detail = `Request failed (${response.status})`;
    try { detail = (await response.json()).detail || detail; } catch { /* non-JSON error */ }
    if (Array.isArray(detail)) detail = detail.map((item) => item.msg).join("; ");
    throw new Error(detail);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() || "";
    for (const frame of frames) {
      const lines = frame.split(/\r?\n/);
      const event = lines.find((line) => line.startsWith("event: "))?.slice(7);
      const data = lines.filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("\n");
      if (event && data) onEvent(event, JSON.parse(data));
    }
    if (done) break;
  }
}
export async function requestMedia(path) {
  const headers = new Headers();
  const accessToken = window.sessionStorage.getItem("nexus_access_token");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  applyGuestHeader(headers);
  const response = await fetch(`${API}${path}`, { headers });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try { detail = (await response.json()).detail || detail; } catch { /* binary response */ }
    throw new Error(detail);
  }
  return URL.createObjectURL(await response.blob());
}
