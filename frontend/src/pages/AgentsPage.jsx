import { useState } from "react";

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
      <header className="header"><div><p className="eyebrow">NEXUS ORCHESTRATION</p><h2>Specialist Agents</h2><p className="description">Bounded specialists selected by NEXUS for focused tasks.</p></div></header>
      <section className="agent-grid">
        {(status.agents || []).map((agent) => <article className="agent-card" key={agent.name}><strong>{agent.name}</strong><span>{agent.status} · {agent.orchestrator} controlled</span><p>{agent.description}</p><div>{agent.capabilities.join(" · ")}</div><textarea value={tasks[agent.slug] || ""} onChange={(event) => setTasks({ ...tasks, [agent.slug]: event.target.value })} placeholder={`Give ${agent.name} a bounded task`} /><button onClick={() => void submit(agent)} disabled={running === agent.slug}>{running === agent.slug ? "Running..." : "Run agent"}</button>{results[agent.slug] && <pre>{results[agent.slug].response}\n\n{results[agent.slug].provider} · {results[agent.slug].model}</pre>}</article>)}
      </section>
      <h3 className="section-title">Infrastructure adapters</h3>
      <section className="infra-grid">
        {Object.entries(status.infrastructure || {}).map(([name, item]) => <article key={name}><strong>{name}</strong><span className={item.available ? "available" : "unavailable"}>{item.available ? "Available" : "Not installed"}</span><code>{item.mode}</code></article>)}
      </section>
    </>
  );
}

export default AgentsPage;
