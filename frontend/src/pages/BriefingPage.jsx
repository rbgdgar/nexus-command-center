import { useMemo, useState } from "react";
import ApprovalCard from "../components/ApprovalCard.jsx";
import GridNumeral from "../components/GridNumeral.jsx";
import StatePill from "../components/StatePill.jsx";
import { formatClock, formatDay, formatMoney, displayName, formatStamp, parseTime, sentence, stateTone } from "../format.js";

const DAY_MS = 86_400_000;
const CAPACITY_CELLS = 24;

function buildLog(audit, history, jobs) {
  const jobNames = Object.fromEntries(jobs.map((job) => [job.id, job.name]));
  const entries = [
    ...audit.map((item) => ({
      key: `audit-${item.id}`, ref: `#${item.id}`, at: parseTime(item.timestamp),
      what: sentence(item.tool), source: "Tool", state: item.approval_state === "not_required" ? "executed" : item.approval_state,
    })),
    ...history.map((item) => ({
      key: `run-${item.id}`, ref: `R-${item.id}`, at: parseTime(item.started_at),
      what: jobNames[item.job_id] || "Automation run", source: "Automation", state: item.status,
    })),
  ].filter((entry) => entry.at);
  return entries.sort((left, right) => right.at - left.at);
}

function BriefingPage({
  approvals, approvalsLoading, audit, automations, automationHistory, spend, operations, runner,
  lastSeen, loading, readOnly = false, onDecide, onOpen, onAsk,
}) {
  const [question, setQuestion] = useState("");
  const log = useMemo(() => buildLog(audit, automationHistory, automations), [audit, automationHistory, automations]);
  const [fallbackSince] = useState(() => new Date(Date.now() - DAY_MS));
  const since = lastSeen || fallbackSince;
  const sinceLabel = lastSeen ? `since ${formatStamp(lastSeen).toLowerCase()}` : "in the last 24 hours";
  const recent = log.filter((entry) => entry.at > since);
  const ranClean = recent.filter((entry) => stateTone(entry.state) === "ok").length;
  const trouble = recent.filter((entry) => stateTone(entry.state) === "bad");
  const services = operations.services || [];
  const notReady = services.filter((service) => service.state !== "ready");
  const notReadyListed = notReady.filter((service) => !/runner/i.test(service.name));
  const readyCount = services.length - notReady.length;
  const budget = Number(spend?.budget_usd) || 0;
  const spent = Number(spend?.spent_usd) || 0;
  const usedShare = budget > 0 ? Math.min(1, spent / budget) : 0;
  const filledCells = Math.round(usedShare * CAPACITY_CELLS);
  const scheduled = automations.filter((job) => job.enabled).sort((left, right) => String(left.next_run).localeCompare(String(right.next_run)));
  const pairedRunners = (runner.nodes || []).filter((node) => node.active);
  const visibleLog = log.slice(0, 12);
  const dividerIndex = lastSeen ? visibleLog.findIndex((entry) => entry.at <= lastSeen) : -1;
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });

  const summary = approvals.length > 0
    ? `${approvals.length} ${approvals.length === 1 ? "action is" : "actions are"} held for your sign-off.`
    : "Nothing is waiting for your sign-off.";

  function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    setQuestion("");
    onAsk(text);
  }

  return (
    <div className="briefing">
      <header className="page-head">
        <div>
          <h1>Briefing</h1>
          <p className="description">{today}. {summary}</p>
        </div>
        <form className="ask" onSubmit={ask}>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={readOnly ? "Chat is off in the read-only demo" : "Ask NEXUS or give it a task"}
            aria-label="Ask NEXUS or give it a task"
            disabled={readOnly}
            maxLength={4000}
          />
          <button className="btn primary" disabled={readOnly || !question.trim()}>Ask</button>
        </form>
      </header>

      <section className="figures" aria-label="Today at a glance" aria-busy={loading || undefined}>
        <button type="button" className={approvals.length ? "figure accent" : "figure"} onClick={() => onOpen("activity")}>
          <span className="figure-label">Need your sign-off<small>{approvals.length ? "nothing runs until you decide" : "the queue is clear"}</small></span>
          <GridNumeral value={approvals.length} label={`${approvals.length} waiting for sign-off`} />
        </button>
        <button type="button" className="figure" onClick={() => onOpen("activity")}>
          <span className="figure-label">Ran clean<small>{sinceLabel}</small></span>
          <GridNumeral value={ranClean} label={`${ranClean} ran clean ${sinceLabel}`} />
        </button>
        <button type="button" className={trouble.length ? "figure trouble" : "figure"} onClick={() => onOpen("activity")}>
          <span className="figure-label">Failed or blocked<small>{sinceLabel}</small></span>
          <GridNumeral value={trouble.length} label={`${trouble.length} failed or blocked ${sinceLabel}`} />
        </button>
        <div className="figure">
          <span className="figure-label">
            Spent this month, USD
            <small>{budget > 0 ? `of a ${formatMoney(budget)} cap` : "no monthly cap set"}</small>
          </span>
          <GridNumeral value={formatMoney(spent)} label={`${formatMoney(spent)} US dollars spent this month`} />
        </div>
      </section>

      <div className="briefing-columns">
        <div className="briefing-main">
          <section aria-labelledby="briefing-signoff">
            <div className="section-head">
              <h2 id="briefing-signoff">Needs your sign-off</h2>
              <button className="link-button" onClick={() => onOpen("activity")}>Approvals and activity</button>
            </div>
            {approvals.length === 0 ? (
              <p className="empty-state">
                {approvalsLoading
                  ? "Checking for requests…"
                  : "Nothing is waiting. When chat, an agent or an automation wants to write a file, send a message or run something privileged, it stops here until you approve it."}
              </p>
            ) : (
              <div className="approval-list">
                {approvals.map((item) => <ApprovalCard key={item.id} item={item} onDecide={onDecide} readOnly={readOnly} />)}
              </div>
            )}
          </section>

          <section aria-labelledby="briefing-log">
            <div className="section-head">
              <h2 id="briefing-log">Activity</h2>
              <button className="link-button" onClick={() => onOpen("activity")}>Full log</button>
            </div>
            {visibleLog.length === 0 ? (
              <p className="empty-state">No tool has run yet. Ask NEXUS something that touches a project and it will show up here.</p>
            ) : (
              <div className="table-scroll">
                <table className="log">
                  <thead><tr><th scope="col">When</th><th scope="col">Ref</th><th scope="col">What ran</th><th scope="col">From</th><th scope="col">Result</th></tr></thead>
                  <tbody>
                    {visibleLog.map((entry, index) => (
                      <LogRow key={entry.key} entry={entry} divider={index === dividerIndex && index > 0 ? lastSeen : null} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="briefing-side">
          <section aria-labelledby="briefing-spend">
            <div className="section-head">
              <h2 id="briefing-spend">Spend cap</h2>
              <span className="section-note">{spend?.month || ""}</span>
            </div>
            <div className="capacity" role="meter" aria-valuemin={0} aria-valuemax={budget || 1} aria-valuenow={spent} aria-label="Spend against the monthly cap">
              {Array.from({ length: CAPACITY_CELLS }, (_, index) => <i key={index} className={index < filledCells ? "used" : ""} />)}
            </div>
            <p className="capacity-note">
              <strong>${formatMoney(spend?.remaining_usd ?? Math.max(0, budget - spent))}</strong> left of ${formatMoney(budget)}
            </p>
            <p className="hint">
              {spend?.paid_models_allowed
                ? "Paid models are allowed. Calls stop when the cap is reached."
                : "Paid models are off. Only free and local models can run."}
            </p>
            {(spend?.breakdown || []).slice(0, 4).map((row) => (
              <div className="kv" key={`${row.provider}:${row.model}`}>
                <span>{row.model}<small>{row.calls} {row.calls === 1 ? "call" : "calls"}</small></span>
                <span className="num">${formatMoney(row.cost_usd)}</span>
              </div>
            ))}
          </section>

          <section aria-labelledby="briefing-systems">
            <div className="section-head">
              <h2 id="briefing-systems">Systems</h2>
              <button className="link-button" onClick={() => onOpen("operations")}>Operations</button>
            </div>
            <div className="kv">
              <span>Services</span>
              <StatePill tone={notReady.length ? "wait" : "ok"} label={`${readyCount} of ${services.length} ready`} />
            </div>
            {notReadyListed.slice(0, 5).map((service) => (
              <div className="kv" key={service.name}>
                <span>{displayName(service.name.replace(/^model:/, ""))}<small>{service.detail}</small></span>
                <StatePill state={service.state} />
              </div>
            ))}
            <div className="kv">
              <span>Local runner<small>{pairedRunners.length ? pairedRunners.map((node) => node.name).join(", ") : "runs approved jobs on your own machine"}</small></span>
              {pairedRunners.length
                ? <StatePill tone="ok" label="Paired" />
                : <button className="link-button" onClick={() => onOpen("runner")}>Pair a machine</button>}
            </div>
          </section>

          <section aria-labelledby="briefing-next">
            <div className="section-head">
              <h2 id="briefing-next">Next automations</h2>
              <button className="link-button" onClick={() => onOpen("automations")}>Automations</button>
            </div>
            {scheduled.length === 0 ? (
              <p className="empty-state">
                Nothing is scheduled. An automation can check system health, a repository or a reminder on a timer.
              </p>
            ) : scheduled.slice(0, 4).map((job) => (
              <div className="kv" key={job.id}>
                <span>{job.name}<small>{sentence(job.job_type)}</small></span>
                <span className="num">{formatStamp(job.next_run)}</span>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}

function LogRow({ entry, divider }) {
  return (
    <>
      {divider && (
        <tr className="log-since"><td colSpan={5}><span>You were last here {formatStamp(divider).toLowerCase()}</span></td></tr>
      )}
      <tr>
        <td className="num">{formatDay(entry.at)} {formatClock(entry.at)}</td>
        <td className="ref">{entry.ref}</td>
        <td><strong>{entry.what}</strong></td>
        <td>{entry.source}</td>
        <td><StatePill state={entry.state} /></td>
      </tr>
    </>
  );
}

export default BriefingPage;
