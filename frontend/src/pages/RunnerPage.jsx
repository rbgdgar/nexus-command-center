import { formatStamp } from "../format.js";
import { useState } from "react";
import StatePill from "../components/StatePill.jsx";

function RunnerPage({ data, pairing, onPair, onCreateJob, onDisable, onRefresh }) {
  const [selectedTool, setSelectedTool] = useState("");
  return (
    <>
      <header className="header"><div><h1>Local runner</h1><p className="description">Run allow-listed jobs on your approved local root without exposing an inbound port.</p></div><button className="page-action" onClick={() => void onRefresh()}>Refresh</button></header>
      <section className="runner-grid">
        <form className="media-form" onSubmit={onPair}>
          <h2>Pair a machine</h2>
          <label className="field"><span>Machine name</span><input name="name" required placeholder="Office PC" /></label>
          <button>Generate credentials</button>
          <p>The runner token is shown once. Store it locally, never in Git.</p>
        </form>
        <form className="media-form" onSubmit={onCreateJob}>
          <h2>Queue a job</h2>
          <label className="field"><span>Machine</span><select name="node_id" required defaultValue=""><option value="" disabled>Select runner</option>{data.nodes.map((node) => <option value={node.id} key={node.id}>{node.name}</option>)}</select></label>
          <label className="field"><span>Tool</span><select name="tool" required value={selectedTool} onChange={(event) => setSelectedTool(event.target.value)}><option value="" disabled>Select tool</option>{data.tools.map((tool) => <option value={tool.name} key={tool.name}>{tool.name} · {tool.risk_level}</option>)}</select></label>
          {selectedTool === "speak_text" ? <div className="runner-speech-fields">
            <label className="field"><span>Text to speak</span><textarea name="speech_text" required maxLength="2000" /></label>
            <label>Rate <input name="speech_rate" type="number" min="120" max="220" defaultValue="170" /></label>
            <label>Volume <input name="speech_volume" type="number" min="0" max="1" step="0.1" defaultValue="1" /></label>
            <label>Voice index <input name="voice_index" type="number" min="0" max="20" placeholder="System default" /></label>
          </div> : selectedTool === "media_control" ? <div className="runner-speech-fields">
            <label>Fixed media action <select name="media_action" defaultValue="play_pause"><option value="play_pause">Play / pause</option><option value="next_track">Next track</option><option value="previous_track">Previous track</option><option value="stop">Stop</option><option value="volume_mute">Mute / unmute</option><option value="volume_down">Volume down</option><option value="volume_up">Volume up</option></select></label>
            <label>Repeat <input name="media_repeat" type="number" min="1" max="10" defaultValue="1" /></label>
          </div> : selectedTool === "launch_app" ? <div className="runner-speech-fields">
            <label>Allowlisted application ID <input name="app_id" required pattern="[a-z0-9][a-z0-9_-]{0,49}" placeholder="notepad" /></label>
            <p>The ID must already exist in the paired machine's local allowlist. Paths and arguments cannot be submitted here.</p>
          </div> : selectedTool === "capture_screenshot" ? <div className="runner-speech-fields">
            <p>Capture is approval-gated. The image is sent outbound over the runner's authenticated HTTPS connection and stored only as a protected media asset.</p>
          </div> : selectedTool ? <label className="field"><span>Arguments (JSON)</span><textarea name="arguments" defaultValue="{}" /></label> : null}
          <button disabled={!data.nodes.length}>Queue job</button>
          <p>Local speech, media controls, and safe writes appear in Activity for approval. Destructive tools do not exist in the runner.</p>
        </form>
      </section>
      {pairing && <section className="runner-secret"><h2>Copy these values now</h2><p>This token cannot be shown again.</p><code>NEXUS_RUNNER_ID={pairing.node.id}</code><code>NEXUS_RUNNER_TOKEN={pairing.runner_token}</code><code>NEXUS_URL={window.location.origin}</code></section>}
      <h2 className="section-title">Paired machines</h2>
      <section className="media-jobs">{data.nodes.map((node) => <article key={node.id}><div><strong>{node.name}</strong><StatePill state={node.active ? "paired" : "disabled"} /></div><p>{node.capabilities.join(" · ")}</p><code>Last seen: {formatStamp(node.last_seen_at)}</code>{node.active && <button onClick={() => onDisable(node)}>Disable runner</button>}</article>)}{!data.nodes.length && <p className="empty-state">No machine is paired. Generate credentials above, then start the runner on that machine with them.</p>}</section>
      <h2 className="section-title">Runner jobs</h2>
      <section className="media-jobs">{data.jobs.map((job) => <article key={job.id}><div><strong>{job.tool}</strong><StatePill state={job.state} /></div><p>{JSON.stringify(job.arguments)}</p>{job.result && <pre className="media-analysis">{JSON.stringify(job.result, null, 2)}</pre>}</article>)}{!data.jobs.length && <p className="empty-state">No jobs yet. Queued jobs and their results appear here.</p>}</section>
    </>
  );
}

export default RunnerPage;
