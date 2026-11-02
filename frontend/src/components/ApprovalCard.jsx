import { useState } from "react";

function ApprovalCard({ item, onDecide }) {
  const [passphrase, setPassphrase] = useState("");
  const needsPassphrase = Boolean(item.step_up_required);
  function approve(event) {
    event.preventDefault();
    const value = passphrase;
    setPassphrase("");
    onDecide(item.id, true, value);
  }
  return (
    <article className="approval-card">
      <div><span>{item.risk_level}</span><strong>{item.proposed_action}</strong></div>
      <code>{item.tool} {JSON.stringify(item.arguments)}</code>
      <form className="approval-actions" onSubmit={approve}>
        {needsPassphrase && (
          <label className="approval-passphrase">
            <span>Approval passphrase</span>
            <input type="password" autoComplete="off" required value={passphrase} onChange={(event) => setPassphrase(event.target.value)} />
          </label>
        )}
        <button type="button" onClick={() => onDecide(item.id, false)}>Deny</button>
        <button type="submit" className="approve">Approve</button>
      </form>
    </article>
  );
}

export default ApprovalCard;
