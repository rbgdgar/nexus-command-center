// Shared display formatting so every page shows times, money and states the same way.

export function parseTime(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatClock(value) {
  const date = parseTime(value);
  if (!date) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDay(value) {
  const date = parseTime(value);
  if (!date) return "";
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfThat = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((startOfToday - startOfThat) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}

export function formatStamp(value) {
  const date = parseTime(value);
  if (!date) return "Never";
  return `${formatDay(date)} ${formatClock(date)}`;
}

export function formatAgo(value, now = Date.now()) {
  const date = parseTime(value);
  if (!date) return "";
  const minutes = Math.max(0, Math.round((now - date.getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} d`;
}

export function formatMoney(value) {
  const amount = Number(value) || 0;
  return amount.toFixed(2);
}

export function humanize(value) {
  return String(value ?? "").replaceAll("_", " ").replaceAll("-", " ");
}

export function sentence(value) {
  const text = humanize(value).trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// Proper names the API returns in lower case.
const DISPLAY_NAMES = {
  openai: "OpenAI", openrouter: "OpenRouter", gemini: "Gemini", groq: "Groq", ollama: "Ollama",
  "llama-cpp": "llama.cpp", llama_cpp: "llama.cpp", "remote-mcp": "Remote MCP", "authenticated-pwa": "Installed app (PWA)",
  sqlite: "SQLite", pollinations: "Pollinations", omniroute: "OmniRoute", freellm: "FreeLLMAPI", airllm: "AirLLM",
  compatible: "OpenAI-compatible", github: "GitHub", mcp: "MCP",
  aws: "AWS CLI", az: "Azure CLI", gcloud: "Google Cloud CLI", kubectl: "kubectl", terraform: "Terraform", docker: "Docker",
};

export function displayName(value) {
  const key = String(value ?? "").trim();
  return DISPLAY_NAMES[key.toLowerCase()] || sentence(key);
}

// Plain words for states, so "executed" reads as "Ran" everywhere.
const STATE_LABELS = {
  executed: "Ran", not_required: "Ran, read-only", setup_required: "Needs setup", approval_required: "Needs sign-off",
  approval_pending: "Needs sign-off", pending: "Waiting", opted_in: "Opted in", opted_out: "Opted out",
  cancellation_requested: "Stopping", denied: "Rejected by you",
};

export function stateLabel(value) {
  const key = String(value ?? "").toLowerCase();
  return STATE_LABELS[key] || sentence(value);
}

// One vocabulary for every state word the API can return.
const STATE_TONES = {
  ready: "ok", operational: "ok", completed: "ok", executed: "ok", approved: "ok", success: "ok",
  succeeded: "ok", ok: "ok", paired: "ok", connected: "ok", configured: "ok", available: "ok",
  indexed: "ok", sent: "ok", active: "ok", enabled: "ok", not_required: "ok", opted_in: "ok", done: "ok",
  online: "ok", healthy: "ok", delivered: "ok", verified: "ok",
  pending: "wait", approval_required: "wait", approval_pending: "wait", queued: "wait", running: "wait",
  setup_required: "wait", attention: "wait", previewed: "wait", authorized: "wait", scheduled: "wait",
  cancellation_requested: "wait", processing: "wait", sending: "wait", resolving: "wait", confirmation_required: "wait",
  blocked: "bad", failed: "bad", error: "bad", timed_out: "bad", completed_with_errors: "bad",
  // A rejection is the operator's own decision, not a failure.
  denied: "off", rejected: "off", cancelled: "off",
  disabled: "off", unavailable: "off", opted_out: "off", not_configured: "off",
};

export function stateTone(value) {
  const key = String(value ?? "").toLowerCase().replaceAll(" ", "_").replaceAll("-", "_");
  return STATE_TONES[key] || "off";
}
