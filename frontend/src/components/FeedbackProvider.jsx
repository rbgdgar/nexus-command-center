import Icon from "./Icon.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FeedbackContext } from "../feedback.js";

const TOAST_MS = 6000;

function FeedbackProvider({ children }) {
  const [request, setRequest] = useState(null);
  const [toasts, setToasts] = useState([]);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  const resolveRef = useRef(null);
  const toastId = useRef(0);

  const open = useCallback((kind, options) => new Promise((resolve) => {
    returnFocusRef.current = document.activeElement;
    resolveRef.current = resolve;
    setRequest({ kind, ...options });
  }), []);

  const finish = useCallback((value) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setRequest(null);
    dialogRef.current?.close();
    returnFocusRef.current?.focus?.();
    resolve?.(value);
  }, []);

  useEffect(() => {
    if (request && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [request]);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message, options = {}) => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((current) => [...current.slice(-3), { id, message, ...options }]);
    window.setTimeout(() => dismissToast(id), options.duration ?? TOAST_MS);
  }, [dismissToast]);

  const value = useMemo(() => ({
    confirm: (options) => open("confirm", options),
    prompt: (options) => open("prompt", options),
    toast,
  }), [open, toast]);

  function submit(event) {
    event.preventDefault();
    if (request?.kind === "prompt") {
      const text = String(new FormData(event.currentTarget).get("value") || "").trim();
      finish(text || null);
    } else {
      finish(true);
    }
  }

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <dialog
        ref={dialogRef}
        className="nexus-dialog"
        aria-labelledby="nexus-dialog-title"
        onCancel={(event) => { event.preventDefault(); finish(request?.kind === "prompt" ? null : false); }}
      >
        {request && (
          <form method="dialog" onSubmit={submit}>
            <h2 id="nexus-dialog-title">{request.title}</h2>
            {request.message && <p>{request.message}</p>}
            {request.kind === "prompt" && (
              <label className="nexus-dialog-field">
                <span>{request.label || request.title}</span>
                <input
                  name="value"
                  defaultValue={request.defaultValue || ""}
                  maxLength={request.maxLength || 200}
                  required
                  autoFocus
                />
              </label>
            )}
            <div className="nexus-dialog-actions">
              <button type="button" onClick={() => finish(request.kind === "prompt" ? null : false)}>
                Cancel
              </button>
              <button
                type="submit"
                className={request.danger ? "danger" : "primary"}
                autoFocus={request.kind !== "prompt"}
              >
                {request.confirmLabel || (request.kind === "prompt" ? "Save" : "Confirm")}
              </button>
            </div>
          </form>
        )}
      </dialog>
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast ${item.tone || ""}`}>
            <span>{item.message}</span>
            {item.action && (
              <button onClick={() => { dismissToast(item.id); item.action.onClick(); }}>
                {item.action.label}
              </button>
            )}
            <button className="toast-dismiss" aria-label="Dismiss notification" onClick={() => dismissToast(item.id)}><Icon name="close" size={16} /></button>
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export default FeedbackProvider;
