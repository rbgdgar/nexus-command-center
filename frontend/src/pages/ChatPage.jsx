import { useEffect, useRef } from "react";
import ChatMessage from "../components/ChatMessage.jsx";
import ModelPicker from "../components/ModelPicker.jsx";

const SUGGESTIONS = [
  { title: "Summarize my project", prompt: "Give me a short overview of the project in my approved root and its main components." },
  { title: "Check repository status", prompt: "What is the current git status and what changed recently?" },
  { title: "Plan a feature", prompt: "Help me plan a new feature step by step. Ask me what it should do first." },
  { title: "Explain a concept", prompt: "Explain retrieval-augmented generation simply, with a small example." },
];

function Composer({ message, setMessage, onSend, onStop, onKeyDown, loading, recording, onRecord, onStopRecording, onCancelRecording, centered }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 240)}px`;
  }, [message]);

  return (
    <div className={centered ? "composer centered" : "composer"}>
      <div className="composer-box">
        <textarea
          ref={textareaRef}
          rows={1}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Message NEXUS…"
          aria-label="Message NEXUS"
        />
        <div className="composer-actions">
          <button
            type="button"
            className={recording ? "composer-icon recording" : "composer-icon"}
            onClick={recording ? onStopRecording : onRecord}
            disabled={loading}
            aria-label={recording ? "Stop and transcribe" : "Voice input"}
            title={recording ? "Stop and transcribe" : "Voice input"}
          >{recording ? "■" : "🎙"}</button>
          {loading ? (
            <button type="button" className="composer-send stop" onClick={onStop} aria-label="Stop generating" title="Stop generating">■</button>
          ) : (
            <button
              type="button"
              className="composer-send"
              onClick={() => onSend()}
              disabled={!message.trim()}
              aria-label="Send message"
              title="Send (Enter)"
            >↑</button>
          )}
        </div>
      </div>
      {recording && <button type="button" className="cancel-recording" onClick={onCancelRecording}>Cancel recording</button>}
      <p className="composer-hint">Enter to send · Shift+Enter for a new line · NEXUS can make mistakes; approvals guard every write.</p>
    </div>
  );
}

function ChatPage({
  messages, models, selectedModel, setSelectedModel, projects,
  message, setMessage, onSend, onStop, onKeyDown, loading,
  recording, onRecord, onStopRecording, onCancelRecording,
  onDelete, onPin, onProject, onIntegrate,
}) {
  const endRef = useRef(null);
  const readyModels = models.filter((item) => item.configured && item.allowed);
  const lastContent = messages.at(-1)?.content;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, lastContent]);

  const composerProps = {
    message, setMessage, onSend, onStop, onKeyDown, loading,
    recording, onRecord, onStopRecording, onCancelRecording,
  };

  return (
    <section className="chat-page">
      <header className="chat-topbar">
        <ModelPicker models={models} value={selectedModel} onChange={setSelectedModel} />
      </header>

      {messages.length === 0 ? (
        <div className="chat-welcome">
          <h2>What can I help with?</h2>
          <Composer {...composerProps} centered />
          <div className="suggestions">
            {SUGGESTIONS.map((item) => (
              <button key={item.title} type="button" onClick={() => onSend(item.prompt)}>
                <strong>{item.title}</strong>
                <span>{item.prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="chat-thread">
            {messages.map((item, index) => (
              <ChatMessage
                key={item.id || index}
                item={item}
                models={readyModels}
                project={projects[0]}
                onDelete={onDelete}
                onPin={onPin}
                onProject={onProject}
                onIntegrate={onIntegrate}
              />
            ))}
            <div ref={endRef} />
          </div>
          <Composer {...composerProps} />
        </>
      )}
    </section>
  );
}

export default ChatPage;
