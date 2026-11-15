import { useState } from "react";
import { formatAgo, sentence } from "../format.js";

function describeValue(value) {
  if (value === null || value === undefined || value === "") return "empty";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

// One request waiting for sign-off: what will run, with which arguments, and the decision.
function ApprovalCard({ item, onDecide, readOnly = false }) {
  const [passphrase, setPassphrase] = useState("");
  const needsPassphrase = Boolean(item.step_up_required);
  const entries = Object.entries(item.arguments || {});
  const asked = item.created_at || item.requested_at;

  function approve(event) {
    event.preventDefault();
    const value = passphrase;
    setPassphrase("");
    onDecide(item.id, true, value);
  }

  return (
    <article className="approval">
      <header>
        <span className="ref" title={String(item.id)}>AP-{String(item.id).slice(0, 8).toUpperCase()}</span>
        <span className="state state-wait"><i aria-hidden="true" />Needs sign-off{asked ? ` · held ${formatAgo(asked)}` : ""}</span>
        <span className="approval-risk">{sentence(String(item.risk_level).toLowerCase())}</span>
      </header>
      <h4>{item.proposed_action}</h4>
      <dl className="approval-args">
        <div><dt>Tool</dt><dd>{sentence(item.tool)}</dd></div>
        {entries.map(([key, value]) => (
          <div key={key}><dt>{sentence(key)}</dt><dd>{describeValue(value)}</dd></div>
        ))}
      </dl>
      <form className="approval-actions" onSubmit={approve}>
        {needsPassphrase && !readOnly && (
          <label className="approval-passphrase">
            <span>Approval passphrase</span>
            <input type="password" autoComplete="off" required value={passphrase} onChange={(event) => setPassphrase(event.target.value)} />
          </label>
        )}
        <button type="submit" className="btn primary" disabled={readOnly}>Approve and run</button>
        <button type="button" className="btn" disabled={readOnly} onClick={() => onDecide(item.id, false)}>Reject</button>
        {readOnly && <span className="hint">Decisions are off in the read-only demo.</span>}
      </form>
    </article>
  );
}

export default ApprovalCard;
