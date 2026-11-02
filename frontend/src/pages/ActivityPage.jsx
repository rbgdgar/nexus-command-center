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
function ActivityPage({ approvals, audit, onDecide }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">SAFETY CONTROL</p><h2>Activity & Audit</h2><p className="description">Review paused actions and tool execution history.</p></div></header>
      <h3 className="section-title">Pending approvals</h3>
      <section className="approval-grid">
        {approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} />)}
        {approvals.length === 0 && <p className="description">No actions are waiting for approval.</p>}
      </section>
      <h3 className="section-title">Audit log</h3>
      <section className="audit-list">
        {audit.map((item) => <div key={item.id}><span>{item.timestamp}</span><strong>{item.tool}</strong><code>{item.approval_state}</code></div>)}
      </section>
    </>
  );
}

export default ActivityPage;
