import { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

function App() {
  const [system, setSystem] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);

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

  function newConversation() {
    setConversationId(null);
    setMessages([]);
    setMessage("");
  }

  async function sendMessage() {
    if (!message.trim() || loading) return;

    const userMessage = {
      role: "user",
      content: message,
    };

    setMessages((current) => [
      ...current,
      userMessage,
    ]);

    const outgoingMessage = message;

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
          <button className="active">
            Command Center
          </button>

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

          {backendOnline
            ? "NEXUS ONLINE"
            : "NEXUS OFFLINE"}
        </div>
      </aside>

      <main className="main">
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

export default App;