import StatePill from "../components/StatePill.jsx";
import { formatStamp, sentence } from "../format.js";

const JOB_TYPES = [
  ["system_health", "System health"],
  ["project_health", "Project health"],
  ["git_status", "Git status"],
  ["docker_status", "Docker status"],
  ["infrastructure_check", "Infrastructure check"],
  ["research", "Research"],
  ["reminder", "Reminder"],
];

const SCHEDULES = [
  ["interval:900", "Every 15 minutes"],
  ["interval:3600", "Every hour"],
  ["interval:21600", "Every 6 hours"],
  ["interval:86400", "Every day"],
];

function describeSchedule(schedule) {
  const preset = SCHEDULES.find(([value]) => value === schedule);
  return preset ? preset[1] : schedule;
}

function AutomationsPage({ jobs, history, onCreate, onToggle, onRun }) {
  const names = Object.fromEntries(jobs.map((job) => [job.id, job.name]));
  return (
    <>
      <header className="page-head">
        <div>
          <h2>Automations</h2>
          <p className="description">Jobs that run on a timer. Each one is an allow-listed check; anything that writes still stops for your sign-off.</p>
        </div>
      </header>

      <section aria-labelledby="automation-new">
        <div className="section-head"><h3 id="automation-new">Schedule a job</h3></div>
        <form className="form-row" onSubmit={onCreate}>
          <label className="field grow"><span>Name</span><input name="name" required maxLength={100} placeholder="Morning repository check" /></label>
          <label className="field"><span>What it does</span>
            <select name="job_type" defaultValue="system_health">{JOB_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
          <label className="field"><span>How often</span>
            <select name="schedule" defaultValue="interval:3600">{SCHEDULES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
          <label className="field grow"><span>Note or reminder text</span><input name="description" maxLength={300} placeholder="Optional" /></label>
          <input type="hidden" name="agent" value="NEXUS" />
          <button type="submit" className="btn primary">Schedule</button>
        </form>
      </section>

      <section aria-labelledby="automation-jobs">
        <div className="section-head"><h3 id="automation-jobs">Scheduled jobs</h3><span className="section-note">{jobs.length} total</span></div>
        {jobs.length === 0 ? (
          <p className="empty-state">Nothing is scheduled yet. Start with a system health check every hour to see how runs appear in the Briefing.</p>
        ) : (
          <div className="table-scroll">
            <table className="log">
              <thead><tr><th scope="col">Job</th><th scope="col">Does</th><th scope="col">Runs</th><th scope="col">Next run</th><th scope="col">Last result</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className={job.enabled ? "" : "muted-row"}>
                    <td><strong>{job.name}</strong>{job.description && <small>{job.description}</small>}</td>
                    <td>{sentence(job.job_type)}</td>
                    <td>{describeSchedule(job.schedule)}</td>
                    <td className="num">{job.enabled ? formatStamp(job.next_run) : "Paused"}</td>
                    <td><StatePill state={job.enabled ? job.status : "disabled"} label={job.enabled ? undefined : "Paused"} /></td>
                    <td className="row-actions">
                      <button className="btn small" onClick={() => onRun(job)} disabled={!job.enabled}>Run now</button>
                      <button className="btn small" onClick={() => onToggle(job)}>{job.enabled ? "Pause" : "Resume"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="automation-runs">
        <div className="section-head"><h3 id="automation-runs">Run history</h3></div>
        {history.length === 0 ? (
          <p className="empty-state">No runs yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="log">
              <thead><tr><th scope="col">Started</th><th scope="col">Ref</th><th scope="col">Job</th><th scope="col">Result</th></tr></thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="num">{formatStamp(item.started_at)}</td>
                    <td className="ref">R-{item.id}</td>
                    <td><strong>{names[item.job_id] || "Removed job"}</strong></td>
                    <td><StatePill state={item.status} /></td>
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

export default AutomationsPage;
