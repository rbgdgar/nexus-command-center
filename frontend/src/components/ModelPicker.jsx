import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "./Icon.jsx";

const GATEWAY_PROVIDERS = new Set(["omniroute", "freellm", "airllm", "compatible"]);
const GROUP_ORDER = ["Ready", "Frontier", "Free", "Gateways", "Local", "Other paid"];

function groupFor(model) {
  if (model.state === "ready" && !model.synced) return "Ready";
  if (GATEWAY_PROVIDERS.has(model.provider)) return "Gateways";
  if (model.cost_tier === "local") return "Local";
  if (model.frontier || (model.provider === "openai" && model.cost_tier === "paid")) return "Frontier";
  if (["free", "free_tier"].includes(model.cost_tier)) return "Free";
  return "Other paid";
}

function formatPrice(model) {
  if (!model.prompt_price && !model.completion_price) return model.cost_tier === "paid" ? "paid" : "free";
  const format = (value) => `$${value < 1 ? value.toFixed(2) : value.toFixed(value < 10 ? 1 : 0)}`;
  return `${format(model.prompt_price)} / ${format(model.completion_price)} per 1M`;
}

function formatContext(tokens) {
  if (!tokens) return "";
  return tokens >= 1_000_000 ? `${Math.round(tokens / 100_000) / 10}M ctx` : `${Math.round(tokens / 1000)}K ctx`;
}

function unavailableReason(model) {
  if (model.state === "ready") return "";
  if (model.state === "blocked") return "Paid models are off (NEXUS_ALLOW_PAID_MODELS)";
  return "Add this provider's key or gateway URL to enable";
}

function ModelPicker({ models, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [onlyReady, setOnlyReady] = useState(true);
  const rootRef = useRef(null);
  const current = models.find((item) => item.id === value);

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const groups = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = models.filter((model) => {
      if (onlyReady && model.state !== "ready" && !terms.length) return false;
      const haystack = `${model.label} ${model.model} ${model.provider}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
    const byGroup = new Map(GROUP_ORDER.map((name) => [name, []]));
    for (const model of filtered) byGroup.get(groupFor(model)).push(model);
    return GROUP_ORDER
      .map((name) => [name, byGroup.get(name).slice(0, 80)])
      .filter(([, items]) => items.length);
  }, [models, query, onlyReady]);

  function choose(model) {
    onChange(model.id);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className="model-picker-root" ref={rootRef}>
      <button
        type="button"
        className="model-picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((state) => !state)}
      >
        <span>{current?.label || "Choose a model"}</span>
        <Icon name="caret" size={16} className="model-picker-caret" />
      </button>
      {open && (
        <div className="model-picker-popover">
          <div className="model-picker-search">
            <input
              autoFocus
              placeholder={`Search ${models.length} models…`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search models"
            />
            <label>
              <input type="checkbox" checked={onlyReady} onChange={(event) => setOnlyReady(event.target.checked)} />
              Ready only
            </label>
          </div>
          <div className="model-picker-list" role="listbox" aria-label="Models">
            {groups.map(([name, items]) => (
              <section key={name}>
                <h4>{name}</h4>
                {items.map((model) => {
                  const reason = unavailableReason(model);
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={model.id === value}
                      key={model.id}
                      className={model.id === value ? "model-option selected" : "model-option"}
                      disabled={Boolean(reason)}
                      title={reason || model.notes}
                      onClick={() => choose(model)}
                    >
                      <span className="model-option-name">{model.label}</span>
                      <span className="model-option-meta">
                        {model.provider} · {formatPrice(model)}
                        {model.context_length ? ` · ${formatContext(model.context_length)}` : ""}
                        {model.capabilities?.includes("vision") ? " · vision" : ""}
                      </span>
                      {reason && <span className="model-option-reason">{reason}</span>}
                    </button>
                  );
                })}
              </section>
            ))}
            {groups.length === 0 && (
              <p className="model-picker-empty">
                {onlyReady ? "No ready models match. Untick “Ready only” to see everything." : "No models match."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ModelPicker;
