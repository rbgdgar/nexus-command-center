function AutomationsPage({ jobs, history, onCreate, onToggle, onRun }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">CONTROLLED BACKGROUND WORK</p><h2>Automations</h2><p className="description">Persistent allow-listed jobs governed by tool safety policy.</p></div></header>
      <form className="automation-form" onSubmit={onCreate}>
        <input name="name" required placeholder="Task name" />
        <input name="description" placeholder="Description or reminder text" />
        <select name="job_type" defaultValue="system_health"><option value="system_health">System health</option><option value="project_health">Project health</option><option value="git_status">Git status</option><option value="docker_status">Docker status</option><option value="infrastructure_check">Infrastructure check</option><option value="research">Research</option><option value="reminder">Reminder</option></select>
        <input name="schedule" required defaultValue="interval:3600" />
        <input name="agent" defaultValue="NEXUS" />
        <button type="submit">Schedule</button>
      </form>
      <section className="automation-list">
        {jobs.map((job) => <article key={job.id}><div><strong>{job.name}</strong><span>{job.status}</span></div><p>{job.description}</p><code>{job.job_type} · {job.schedule} · next {job.next_run}</code><footer><button onClick={() => onToggle(job)}>{job.enabled ? "Disable" : "Enable"}</button><button onClick={() => onRun(job)} disabled={!job.enabled}>Run now</button></footer></article>)}
        {jobs.length === 0 && <p className="description">No automations configured.</p>}
      </section>
      <h3 className="section-title">Execution logs</h3>
      <section className="audit-list">{history.map((item) => <div key={item.id}><span>{item.started_at}</span><strong>{item.job_id}</strong><code>{item.status}</code></div>)}</section>
    </>
  );
}

export default AutomationsPage;
