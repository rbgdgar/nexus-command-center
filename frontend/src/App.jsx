import { useEffect, useRef, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

function App() {
  const [system, setSystem] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [activePage, setActivePage] = useState("command");
  const [memories, setMemories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [indexing, setIndexing] = useState(false);
  const [approvals, setApprovals] = useState([]);
  const [audit, setAudit] = useState([]);
  const [integrations, setIntegrations] = useState({ mcp: [], github: {} });
  const [agentStatus, setAgentStatus] = useState({ agents: [], infrastructure: {} });
  const [recording, setRecording] = useState(false);
  const [voicePlayback, setVoicePlayback] = useState(false);
  const [automations, setAutomations] = useState([]);
  const [automationHistory, setAutomationHistory] = useState([]);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelRecordingRef = useRef(false);
  const [memoryForm, setMemoryForm] = useState({
    category: "fact", key: "", content: "", importance: 5,
  });

  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);

  async function loadSystem() {
    try {
      const res = await fetch(`${API}/api/system`);
      const data = await res.json();

      setSystem(data);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }

  async function loadConversations() {
    try {
      const res = await fetch(`${API}/api/conversations`);
      const data = await res.json();

      setConversations(data.conversations || []);
    } catch (error) {
      console.error("Unable to load conversations:", error);
    }
  }

  async function loadConversation(id) {
    try {
      const res = await fetch(
        `${API}/api/conversations/${id}`
      );

      const data = await res.json();

      setConversationId(id);
      setMessages(data.messages || []);
    } catch (error) {
      console.error("Unable to load conversation:", error);
    }
  }

  async function loadMemories() {
    const res = await fetch(`${API}/api/memories`);
    const data = await res.json();
    setMemories(data.memories || []);
  }

  async function loadProjects() {
    const res = await fetch(`${API}/api/projects`);
    const data = await res.json();
    setProjects(data.projects || []);
  }

  async function indexProject() {
    setIndexing(true);
    try {
      await fetch(`${API}/api/projects/index`, { method: "POST" });
      await loadSafety();
      await loadProjects();
    } finally {
      setIndexing(false);
    }
  }

  async function loadSafety() {
    const [approvalRes, auditRes] = await Promise.all([
      fetch(`${API}/api/approvals?state=pending`),
      fetch(`${API}/api/audit`),
    ]);
    const approvalData = await approvalRes.json();
    const auditData = await auditRes.json();
    setApprovals(approvalData.approvals || []);
    setAudit(auditData.records || []);
  }

  async function loadIntegrations() {
    const res = await fetch(`${API}/api/integrations`);
    setIntegrations(await res.json());
  }

  async function loadAgents() {
    const res = await fetch(`${API}/api/agents`);
    setAgentStatus(await res.json());
  }

  async function loadAutomations() {
    const [jobsRes, historyRes] = await Promise.all([
      fetch(`${API}/api/automations`),
      fetch(`${API}/api/automations/history`),
    ]);
    setAutomations((await jobsRes.json()).jobs || []);
    setAutomationHistory((await historyRes.json()).history || []);
  }

  async function createAutomation(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await fetch(`${API}/api/automations`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    event.currentTarget.reset();
    await loadAutomations();
  }

  async function toggleAutomation(job) {
    await fetch(`${API}/api/automations/${job.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !job.enabled }),
    });
    await loadAutomations();
  }

  async function runAutomation(job) {
    await fetch(`${API}/api/automations/${job.id}/run`, { method: "POST" });
    await Promise.all([loadAutomations(), loadSafety()]);
  }

  async function decideApproval(id, approved) {
    await fetch(`${API}/api/approvals/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    });
    await Promise.all([loadSafety(), loadProjects()]);
  }

  async function saveMemory(event) {
    event.preventDefault();
    const res = await fetch(`${API}/api/memories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(memoryForm),
    });
    if (!res.ok) return;
    setMemoryForm({ category: "fact", key: "", content: "", importance: 5 });
    await loadMemories();
  }

  async function deleteMemory(memory) {
    if (!window.confirm(`Forget memory "${memory.key}"? This cannot be undone.`)) return;
    const res = await fetch(`${API}/api/memories/${memory.id}`, { method: "DELETE" });
    if (res.ok) await loadMemories();
  }

  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setMessage("");
  }

  async function sendMessage(transcribedMessage = null) {
    const text = typeof transcribedMessage === "string" ? transcribedMessage : message;
    if (!text.trim() || loading) return;

    const userMessage = {
      role: "user",
      content: text,
    };

    setMessages((current) => [
      ...current,
      userMessage,
    ]);

    const outgoingMessage = text;

    setMessage("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: outgoingMessage,
          conversation_id: conversationId,
        }),
      });

      const data = await res.json();

      setConversationId(data.conversation_id);

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.response,
        },
      ]);

      if (voicePlayback && "speechSynthesis" in window) {
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.response));
      }

      await loadConversations();
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "Unable to reach the NEXUS backend.",
        },
      ]);

      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    chunksRef.current = [];
    cancelRecordingRef.current = false;
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => chunksRef.current.push(event.data);
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      setRecording(false);
      if (cancelRecordingRef.current) return;
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
      const form = new FormData();
      form.append("audio", blob, "recording.webm");
      const res = await fetch(`${API}/api/voice/transcribe`, { method: "POST", body: form });
      if (!res.ok) return;
      const data = await res.json();
      setMessage(data.transcript);
      await sendMessage(data.transcript);
    };
    recorder.start();
    setRecording(true);
  }

  function stopRecording(cancel = false) {
    cancelRecordingRef.current = cancel;
    recorderRef.current?.stop();
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  }

  useEffect(() => {
    loadSystem();
    loadConversations();
    loadMemories();
    loadProjects();
    loadSafety();
    loadIntegrations();
    loadAgents();
    loadAutomations();

    const interval = setInterval(
      loadSystem,
      5000
    );

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">N</div>

          <div>
            <h1>NEXUS</h1>
            <span>PERSONAL AI OS</span>
          </div>
        </div>

        <button
          className="new-chat"
          onClick={newConversation}
        >
          + New Chat
        </button>

        <div className="conversation-list">
          <p className="sidebar-label">
            CONVERSATIONS
          </p>

          {conversations.length === 0 && (
            <p className="empty-sidebar">
              No conversations yet.
            </p>
          )}

          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              className={
                conversation.id === conversationId
                  ? "conversation-item active-conversation"
                  : "conversation-item"
              }
              onClick={() =>
                loadConversation(conversation.id)
              }
            >
              {conversation.title}
            </button>
          ))}
        </div>

        <nav>
          <button
            className={activePage === "command" ? "active" : ""}
            onClick={() => setActivePage("command")}
          >
            Command Center
          </button>

          <button
            className={activePage === "projects" ? "active" : ""}
            onClick={() => {
              setActivePage("projects");
              loadProjects();
            }}
          >Projects</button>
          <button
            className={activePage === "agents" ? "active" : ""}
            onClick={() => {
              setActivePage("agents");
              loadAgents();
            }}
          >Agents</button>
          <button>System</button>
          <button
            className={activePage === "memory" ? "active" : ""}
            onClick={() => {
              setActivePage("memory");
              loadMemories();
            }}
          >Memory</button>
          <button
            className={activePage === "activity" ? "active" : ""}
            onClick={() => {
              setActivePage("activity");
              loadSafety();
            }}
          >Activity / Audit</button>
          <button
            className={activePage === "integrations" ? "active" : ""}
            onClick={() => {
              setActivePage("integrations");
              loadIntegrations();
            }}
          >Integrations</button>
          <button
            className={activePage === "voice" ? "active" : ""}
            onClick={() => setActivePage("voice")}
          >Voice Settings</button>
          <button
            className={activePage === "automations" ? "active" : ""}
            onClick={() => {
              setActivePage("automations");
              loadAutomations();
            }}
          >Automations</button>
        </nav>

        <div className="sidebar-status">
          <span
            className={
              backendOnline
                ? "status-dot online"
                : "status-dot offline"
            }
          />

          {backendOnline
            ? "NEXUS ONLINE"
            : "NEXUS OFFLINE"}
        </div>
      </aside>

      <main className="main">
        {activePage === "memory" ? (
          <MemoryPage
            memories={memories}
            form={memoryForm}
            setForm={setMemoryForm}
            onSave={saveMemory}
            onDelete={deleteMemory}
          />
        ) : activePage === "projects" ? (
          <ProjectsPage projects={projects} indexing={indexing} onIndex={indexProject} />
        ) : activePage === "activity" ? (
          <ActivityPage approvals={approvals} audit={audit} onDecide={decideApproval} />
        ) : activePage === "integrations" ? (
          <IntegrationsPage integrations={integrations} />
        ) : activePage === "agents" ? (
          <AgentsPage status={agentStatus} />
        ) : activePage === "voice" ? (
          <VoiceSettings playback={voicePlayback} setPlayback={setVoicePlayback} />
        ) : activePage === "automations" ? (
          <AutomationsPage jobs={automations} history={automationHistory} onCreate={createAutomation} onToggle={toggleAutomation} onRun={runAutomation} />
        ) : (
          <>
        <header className="header">
          <div>
            <p className="eyebrow">
              LOCAL INTELLIGENCE
            </p>

            <h2>Command Center</h2>

            <p className="description">
              Persistent local AI with system awareness.
            </p>
          </div>

          <div className="runtime">
            <span
              className={
                backendOnline
                  ? "status-dot online"
                  : "status-dot offline"
              }
            />

            {backendOnline
              ? "SYSTEM ONLINE"
              : "SYSTEM OFFLINE"}
          </div>
        </header>

        <section className="metrics">
          <Metric
            title="CPU"
            value={
              system
                ? `${system.cpu.cpu_percent}%`
                : "--"
            }
          />

          <Metric
            title="MEMORY"
            value={
              system
                ? `${system.memory.percent_used}%`
                : "--"
            }
          />

          <Metric
            title="AVAILABLE RAM"
            value={
              system
                ? `${system.memory.available_gb} GB`
                : "--"
            }
          />

          <Metric
            title="FREE DISK"
            value={
              system
                ? `${system.disk.free_gb} GB`
                : "--"
            }
          />
        </section>

        <section className="assistant-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                AI AGENT
              </p>

              <h3>NEXUS Assistant</h3>
            </div>

            <span className="model">
              LOCAL • QWEN3
            </span>
          </div>

          <div className="conversation">
            {messages.length === 0 ? (
              <div className="nexus-message">
                NEXUS is ready.
              </div>
            ) : (
              messages.map((item, index) => (
                <ChatMessage
                  key={index}
                  role={item.role}
                  content={item.content}
                />
              ))
            )}

            {loading && (
              <div className="chat-message assistant-message">
                <span className="message-role">
                  NEXUS
                </span>

                <div className="message-content">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="input-area">
            <button
              className={recording ? "mic-button recording" : "mic-button"}
              onClick={recording ? () => stopRecording(false) : startRecording}
              disabled={loading}
              title={recording ? "Stop and transcribe" : "Start push-to-talk"}
            >{recording ? "Stop" : "Mic"}</button>
            <textarea
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              onKeyDown={handleKeyDown}
              placeholder="Ask NEXUS anything..."
            />

            <button
              onClick={sendMessage}
              disabled={loading}
            >
              {loading ? "..." : "Send"}
            </button>
          </div>

          {recording && <button className="cancel-recording" onClick={() => stopRecording(true)}>Cancel recording</button>}

          <p className="hint">
            Enter to send • Shift + Enter for new line
          </p>
        </section>
          </>
        )}
      </main>
    </div>
  );
}

function Metric({ title, value }) {
  return (
    <div className="metric-card">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ChatMessage({ role, content }) {
  const isUser = role === "user";

  return (
    <div
      className={
        isUser
          ? "chat-message user-message"
          : "chat-message assistant-message"
      }
    >
      <span className="message-role">
        {isUser ? "YOU" : "NEXUS"}
      </span>

      <div className="message-content">
        {content}
      </div>
    </div>
  );
}

function MemoryPage({ memories, form, setForm, onSave, onDelete }) {
  return (
    <>
      <header className="header">
        <div>
          <p className="eyebrow">LONG-TERM CONTEXT</p>
          <h2>Memory</h2>
          <p className="description">Inspect and manage durable NEXUS knowledge.</p>
        </div>
      </header>
      <form className="memory-form" onSubmit={onSave}>
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {['fact', 'preference', 'project', 'environment', 'architecture', 'note'].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input required placeholder="Key" value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value })} />
        <input required placeholder="Memory content" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
        <input type="number" min="1" max="10" value={form.importance} onChange={(event) => setForm({ ...form, importance: Number(event.target.value) })} />
        <button type="submit">Remember</button>
      </form>
      <section className="memory-grid">
        {memories.map((memory) => (
          <article className="memory-card" key={memory.id}>
            <div><span>{memory.category}</span><strong>{memory.key}</strong></div>
            <p>{memory.content}</p>
            <footer>Importance {memory.importance} · {memory.source}<button onClick={() => onDelete(memory)}>Forget</button></footer>
          </article>
        ))}
        {memories.length === 0 && <p className="description">No long-term memories stored.</p>}
      </section>
    </>
  );
}

function ProjectsPage({ projects, indexing, onIndex }) {
  return (
    <>
      <header className="header">
        <div>
          <p className="eyebrow">LOCAL KNOWLEDGE</p>
          <h2>Projects</h2>
          <p className="description">Approved repositories available for local retrieval.</p>
        </div>
        <button className="page-action" onClick={onIndex} disabled={indexing}>
          {indexing ? "Indexing..." : "Re-index"}
        </button>
      </header>
      <section className="project-grid">
        {projects.map((project) => (
          <article className="project-card" key={project.id}>
            <div className="project-title"><strong>{project.name}</strong><span>{project.status}</span></div>
            <code>{project.root_path}</code>
            <div className="project-stats"><span>{project.indexed_file_count} indexed files</span><span>{project.last_indexed_at || "Never indexed"}</span></div>
          </article>
        ))}
      </section>
    </>
  );
}

function ActivityPage({ approvals, audit, onDecide }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">SAFETY CONTROL</p><h2>Activity & Audit</h2><p className="description">Review paused actions and tool execution history.</p></div></header>
      <h3 className="section-title">Pending approvals</h3>
      <section className="approval-grid">
        {approvals.map((item) => (
          <article className="approval-card" key={item.id}>
            <div><span>{item.risk_level}</span><strong>{item.proposed_action}</strong></div>
            <code>{item.tool} {JSON.stringify(item.arguments)}</code>
            <div className="approval-actions"><button onClick={() => onDecide(item.id, false)}>Deny</button><button className="approve" onClick={() => onDecide(item.id, true)}>Approve</button></div>
          </article>
        ))}
        {approvals.length === 0 && <p className="description">No actions are waiting for approval.</p>}
      </section>
      <h3 className="section-title">Audit log</h3>
      <section className="audit-list">
        {audit.map((item) => <div key={item.id}><span>{item.timestamp}</span><strong>{item.tool}</strong><code>{item.approval_state}</code></div>)}
      </section>
    </>
  );
}

function IntegrationsPage({ integrations }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">PROVIDER ADAPTERS</p><h2>Integrations</h2><p className="description">Read-only external context configured through environment variables.</p></div></header>
      <section className="integration-grid">
        <article className="integration-card"><strong>GitHub</strong><span>{integrations.github?.configured ? "Configured" : "Not configured"}</span><p>{integrations.github?.repository || "Set NEXUS_GITHUB_REPOSITORY"}</p><code>{integrations.github?.authenticated ? "Authenticated read-only" : "Public read-only"}</code></article>
        {(integrations.mcp || []).map((server) => <article className="integration-card" key={server.name}><strong>{server.name}</strong><span>{server.status}</span><p>{server.transport}</p><code>{server.endpoint}</code></article>)}
        {(integrations.mcp || []).length === 0 && <article className="integration-card"><strong>MCP</strong><span>Not configured</span><p>Register servers with NEXUS_MCP_SERVERS.</p></article>}
      </section>
    </>
  );
}

function AgentsPage({ status }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">NEXUS ORCHESTRATION</p><h2>Specialist Agents</h2><p className="description">Bounded specialists selected by NEXUS for focused tasks.</p></div></header>
      <section className="agent-grid">
        {(status.agents || []).map((agent) => <article className="agent-card" key={agent.name}><strong>{agent.name}</strong><span>{agent.orchestrator} controlled</span><p>{agent.description}</p><div>{agent.capabilities.join(" · ")}</div></article>)}
      </section>
      <h3 className="section-title">Infrastructure adapters</h3>
      <section className="infra-grid">
        {Object.entries(status.infrastructure || {}).map(([name, item]) => <article key={name}><strong>{name}</strong><span className={item.available ? "available" : "unavailable"}>{item.available ? "Available" : "Not installed"}</span><code>{item.mode}</code></article>)}
      </section>
    </>
  );
}

function VoiceSettings({ playback, setPlayback }) {
  return (
    <>
      <header className="header"><div><p className="eyebrow">LOCAL-FIRST AUDIO</p><h2>Voice Settings</h2><p className="description">Push-to-talk only. Always-listening and wake word are disabled.</p></div></header>
      <section className="voice-settings"><label><input type="checkbox" checked={playback} onChange={(event) => setPlayback(event.target.checked)} /> Speak NEXUS responses using browser speech synthesis</label><p>Speech-to-text audio is sent only to the local NEXUS backend. Configure <code>NEXUS_VOICE_STT_PROVIDER=faster-whisper</code> for local transcription.</p></section>
    </>
  );
}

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

export default App;
