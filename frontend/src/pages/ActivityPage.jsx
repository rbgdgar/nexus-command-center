import { useState } from "react";
import ApprovalCard from "../components/ApprovalCard.jsx";
import StatePill from "../components/StatePill.jsx";
import { formatStamp, humanize, sentence, stateTone } from "../format.js";

const FILTERS = [
  ["all", "All"],
  ["ok", "Ran"],
  ["wait", "Waiting"],
  ["bad", "Failed or blocked"],
];

function summarize(value) {
  const entries = Object.entries(value || {});
  if (entries.length === 0) return "None";
  return entries.map(([key, item]) => `${humanize(key)}: ${typeof item === "string" ? item : JSON.stringify(item)}`).join(" · ");
}

function ActivityPage({ approvals, audit, onDecide, readOnly = false }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const rows = audit.filter((item) => {
    const state = item.approval_state === "not_required" ? "executed" : item.approval_state;
    if (filter !== "all" && stateTone(state) !== filter) return false;
    return !query.trim() || `${item.tool} ${JSON.stringify(item.arguments || {})}`.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <>
      <header className="page-head">
        <div>
          <h2>Approvals & activity</h2>
          <p className="description">Decide what is waiting, then check everything NEXUS has run on your behalf.</p>
        </div>
      </header>

      <section aria-labelledby="activity-waiting">
        <div className="section-head"><h3 id="activity-waiting">Needs your sign-off</h3><span className="section-note">{approvals.length} waiting</span></div>
        {approvals.length === 0
          ? <p className="empty-state">Nothing is waiting. Writes, messages and privileged actions stop here until you approve them.</p>
          : <div className="approval-list">{approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} readOnly={readOnly} />)}</div>}
      </section>

      <section aria-labelledby="activity-log">
        <div className="section-head">
          <h3 id="activity-log">Activity log</h3>
          <div className="filters">
            <div className="segmented" role="group" aria-label="Filter by result">
              {FILTERS.map(([value, label]) => (
                <button key={value} type="button" className={filter === value ? "active" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools and arguments" aria-label="Search the activity log" />
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="empty-state">{audit.length === 0 ? "No tool has run yet." : "No entries match this filter."}</p>
        ) : (
          <div className="table-scroll">
            <table className="log">
              <thead><tr><th scope="col">When</th><th scope="col">Ref</th><th scope="col">Tool</th><th scope="col">Arguments</th><th scope="col">Result</th></tr></thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td className="num">{formatStamp(item.timestamp)}</td>
                    <td className="ref">#{item.id}</td>
                    <td><strong>{sentence(item.tool)}</strong></td>
                    <td className="clip">{summarize(item.arguments)}</td>
                    <td><StatePill state={item.approval_state === "not_required" ? "executed" : item.approval_state} label={item.approval_state === "not_required" ? "Ran, read-only" : undefined} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default ActivityPage;
