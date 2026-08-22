import { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

function App() {
  const [system, setSystem] = useState(null);
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("NEXUS is ready.");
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

  async function sendMessage() {
    if (!message.trim() || loading) return;

    setLoading(true);
    setResponse("Thinking...");

    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
        }),
      });

      const data = await res.json();

      setResponse(data.response);
      setMessage("");
    } catch {
      setResponse("Unable to reach the NEXUS backend.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  useEffect(() => {
    loadSystem();

    const interval = setInterval(loadSystem, 5000);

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

        <nav>
          <button className="active">Command Center</button>
          <button>Projects</button>
          <button>Agents</button>
          <button>System</button>
          <button>Memory</button>
          <button>Settings</button>
        </nav>

        <div className="sidebar-status">
          <span
            className={
              backendOnline
                ? "status-dot online"
                : "status-dot offline"
            }
          />

          {backendOnline ? "NEXUS ONLINE" : "NEXUS OFFLINE"}
        </div>
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <p className="eyebrow">LOCAL INTELLIGENCE</p>
            <h2>Command Center</h2>

            <p className="description">
              Monitor your system and interact with your local AI agent.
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

            {backendOnline ? "SYSTEM ONLINE" : "SYSTEM OFFLINE"}
          </div>
        </header>

        <section className="metrics">
          <Metric
            title="CPU"
            value={system ? `${system.cpu.cpu_percent}%` : "--"}
          />

          <Metric
            title="MEMORY"
            value={system ? `${system.memory.percent_used}%` : "--"}
          />

          <Metric
            title="AVAILABLE RAM"
            value={system ? `${system.memory.available_gb} GB` : "--"}
          />

          <Metric
            title="FREE DISK"
            value={system ? `${system.disk.free_gb} GB` : "--"}
          />
        </section>

        <section className="assistant-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">AI AGENT</p>
              <h3>NEXUS Assistant</h3>
            </div>

            <span className="model">LOCAL • QWEN3</span>
          </div>

          <div className="conversation">
            <div className="nexus-message">
              {response}
            </div>
          </div>

          <div className="input-area">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask NEXUS anything..."
            />

            <button
              onClick={sendMessage}
              disabled={loading}
            >
              {loading ? "Thinking..." : "Send"}
            </button>
          </div>

          <p className="hint">
            Enter to send • Shift + Enter for new line
          </p>
        </section>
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

export default App;