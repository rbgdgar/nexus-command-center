import ApprovalCard from "../components/ApprovalCard.jsx";

function ActivityPage({ approvals, audit, onDecide }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">SAFETY CONTROL</p><h2>Activity & Audit</h2><p className="description">Review paused actions and tool execution history.</p></div></header>
      <h3 className="section-title">Pending approvals</h3>
      <section className="approval-grid">
        {approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} />)}
        {approvals.length === 0 && <p className="empty-state">No actions are waiting for approval.</p>}
      </section>
      <h3 className="section-title">Audit log</h3>
      <section className="audit-list">
        {audit.map((item) => <div key={item.id}><span>{item.timestamp}</span><strong>{item.tool}</strong><code>{item.approval_state}</code></div>)}
      </section>
    </>
  );
}

export default ActivityPage;
