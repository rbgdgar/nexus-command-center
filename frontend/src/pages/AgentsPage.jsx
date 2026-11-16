import { displayName, sentence } from "../format.js";
import { useState } from "react";
import StatePill from "../components/StatePill.jsx";

function AgentsPage({ status, onRun, onError }) {
  const [tasks, setTasks] = useState({});
  const [results, setResults] = useState({});
  const [running, setRunning] = useState("");

  async function submit(agent) {
    const message = tasks[agent.slug]?.trim();
    if (!message) return;
    setRunning(agent.slug);
    try {
      const result = await onRun(agent.slug, message);
      setResults((current) => ({ ...current, [agent.slug]: result }));
    } catch (error) {
      onError(`${agent.name} failed`, error);
    } finally { setRunning(""); }
  }

  return (
    <>
      <header className="header"><div><h1>Agents</h1><p className="description">Specialists with a narrow job each. Give one a task and it answers within its own limits; it cannot run tools on its own.</p></div></header>
      <section className="agent-grid">
        {(status.agents || []).map((agent) => <article className="agent-card" key={agent.name}><strong>{agent.name}</strong><span>{sentence(agent.status)} · run by {agent.orchestrator}</span><p>{agent.description}</p><div>{agent.capabilities.join(" · ")}</div><textarea value={tasks[agent.slug] || ""} onChange={(event) => setTasks({ ...tasks, [agent.slug]: event.target.value })} placeholder={`What should ${agent.name} do?`} aria-label={`Task for ${agent.name}`} /><button className="btn primary" onClick={() => void submit(agent)} disabled={running === agent.slug || !tasks[agent.slug]?.trim()}>{running === agent.slug ? "Running..." : "Run agent"}</button>{results[agent.slug] && <pre>{results[agent.slug].response}\n\n{results[agent.slug].provider} · {results[agent.slug].model}</pre>}</article>)}
      </section>
      <h2 className="section-title">Infrastructure adapters</h2>
      <section className="infra-grid">
        {Object.entries(status.infrastructure || {}).map(([name, item]) => <article key={name}><strong>{displayName(name)}</strong><StatePill tone={item.available ? "ok" : "off"} label={item.available ? "Available" : "Not installed"} /><code>{item.mode}</code></article>)}
      </section>
    </>
  );
}

export default AgentsPage;
