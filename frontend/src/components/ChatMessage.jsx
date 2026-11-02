import { lazy, Suspense, useState } from "react";

// Loaded on demand so the markdown stack stays out of the initial bundle.
const Markdown = lazy(() => import("./Markdown.jsx"));

const TOOL_STATE_LABELS = {
  executed: "done",
  approval_required: "waiting for approval",
  blocked: "blocked",
  error: "failed",
};

function ChatMessage({ item, models, project, onDelete, onPin, onProject, onIntegrate, publicMode = false }) {
  const isUser = item.role === "user";
  const [integrating, setIntegrating] = useState(false);
  const [preview, setPreview] = useState(null);
  const [working, setWorking] = useState(false);
  const [actionError, setActionError] = useState("");
  const actions = new Set((item.actions || []).map((action) => action.action));
  const persisted = Number.isInteger(item.id);
  const [copied, setCopied] = useState(false);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(item.content || "");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  async function previewIntegration(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [provider, ...modelParts] = String(form.get("target") || "").split(":");
    setWorking(true);
    setActionError("");
    try {
      setPreview(await onIntegrate(item, {
        provider,
        model: modelParts.join(":"),
        instruction: form.get("instruction"),
        confirmed: false,
      }));
    } catch (error) {
      setActionError(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function confirmIntegration() {
    setWorking(true);
    setActionError("");
    try {
      await onIntegrate(item, {
        provider: preview.provider,
        model: preview.model,
        instruction: preview.instruction,
        confirmed: true,
      });
      setIntegrating(false);
      setPreview(null);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div
      className={
        isUser
          ? "chat-message user-message"
          : "chat-message assistant-message"
      }
    >
      <span className="message-role">
        {isUser ? "YOU" : "NEXUS"}
        {!isUser && item.model ? ` • ${item.model}` : ""}
      </span>

      {item.tools?.length > 0 && (
        <ul className="tool-activity" aria-label="Tool activity">
          {item.tools.map((tool, index) => (
            <li key={`${tool.name}-${index}`} className={`tool-chip tool-${tool.state}`}>
              {tool.name.replaceAll("_", " ")} · {TOOL_STATE_LABELS[tool.state] || tool.state}
            </li>
          ))}
        </ul>
      )}
      <div className="message-content" aria-live={item.streaming ? "polite" : undefined} aria-busy={item.streaming || undefined}>
        {item.content
          ? (isUser ? item.content : <Suspense fallback={<div className="markdown plain">{item.content}</div>}><Markdown>{item.content}</Markdown></Suspense>)
          : (item.streaming ? <span className="typing-indicator">Thinking</span> : null)}
        {item.streaming && item.content && <span className="stream-cursor" aria-hidden="true" />}
      </div>
      {item.stopped && <p className="hint">Stopped before completion; this partial reply was not saved.</p>}
      {persisted && <div className="message-actions">
        {!isUser && <button onClick={() => void copyMessage()}>{copied ? "Copied" : "Copy"}</button>}
        <button onClick={() => void onDelete(item)}>Delete</button>
        {!publicMode && <>
          <button onClick={() => void onPin(item)} disabled={actions.has("pinned")}>{actions.has("pinned") ? "Pinned" : "Pin"}</button>
          <button onClick={() => void onProject(item)} disabled={!project || actions.has("project")}>{actions.has("project") ? "Added to Project" : "Add to Project"}</button>
          <button onClick={() => { setIntegrating((current) => !current); setPreview(null); setActionError(""); }} disabled={!models.length}>Integrate</button>
        </>}
      </div>}
      {integrating && <section className="message-integration">
        <strong>Integration handoff</strong>
        <p>Preview the exact provider, model, instruction, and message size before NEXUS sends this content outside the current chat route.</p>
        {!preview ? <form onSubmit={previewIntegration}>
          <select name="target" required defaultValue={models[0]?.id || ""}>{models.map((modelItem) => <option key={modelItem.id} value={modelItem.id}>{modelItem.label} · {modelItem.cost_tier}</option>)}</select>
          <textarea name="instruction" required maxLength="2000" defaultValue="Continue from this message and provide an actionable result." />
          <button disabled={working}>{working ? "Preparing..." : "Preview integration"}</button>
        </form> : <div className="integration-preview">
          <code>{preview.provider} · {preview.model} · {preview.cost_tier}</code>
          <p>{preview.content_characters} characters will be sent.</p>
          <p><strong>Instruction:</strong> {preview.instruction}</p>
          <blockquote>{preview.content_preview}{preview.content_characters > 500 ? "…" : ""}</blockquote>
          <div><button onClick={() => setPreview(null)} disabled={working}>Back</button><button onClick={() => void confirmIntegration()} disabled={working}>{working ? "Integrating..." : "Confirm integration"}</button></div>
        </div>}
        {actionError && <p className="action-error">{actionError}</p>}
      </section>}
    </div>
  );
}

export default ChatMessage;
