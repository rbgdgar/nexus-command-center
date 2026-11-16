import { useEffect, useRef } from "react";
import ChatMessage from "../components/ChatMessage.jsx";
import ModelPicker from "../components/ModelPicker.jsx";
import Icon from "../components/Icon.jsx";

const SUGGESTIONS = [
  { shelf: "Projects", title: "Summarize my project", prompt: "Give me a short overview of the project in my approved root and its main components." },
  { shelf: "Repository", title: "Check repository status", prompt: "What is the current git status and what changed recently?" },
  { shelf: "Planning", title: "Plan a feature", prompt: "Help me plan a new feature step by step. Ask me what it should do first." },
  { shelf: "Concepts", title: "Explain a concept", prompt: "Explain retrieval-augmented generation simply, with a small example." },
];

const PUBLIC_SUGGESTIONS = [
  { shelf: "Writing", title: "Write something", prompt: "Write a friendly, concise email asking my team to move Friday's meeting to Monday." },
  { shelf: "Learning", title: "Learn a topic", prompt: "Explain how large language models work, step by step, for a beginner." },
  { shelf: "Code", title: "Write code", prompt: "Write a Python function that removes duplicates from a list while keeping order, with a short explanation." },
  { shelf: "Planning", title: "Plan something", prompt: "Help me plan a productive 3-day weekend trip on a small budget. Ask me where I am first." },
];

function Composer({ message, setMessage, onSend, onStop, onKeyDown, loading, recording, onRecord, onStopRecording, onCancelRecording, centered, publicMode, usage, maxChars, readOnly = false }) {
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
          placeholder={readOnly ? "Chat is off in the read-only demo" : "Message NEXUS…"}
          aria-label="Message NEXUS"
          disabled={readOnly}
        />
        <div className="composer-actions">
          <button
            type="button"
            className={recording ? "composer-icon recording" : "composer-icon"}
            onClick={recording ? onStopRecording : onRecord}
            disabled={loading || readOnly}
            aria-label={recording ? "Stop and transcribe" : "Voice input"}
            title={recording ? "Stop and transcribe" : "Voice input"}
          ><Icon name={recording ? "stop" : "mic"} /></button>
          {loading ? (
            <button type="button" className="composer-send stop" onClick={onStop} aria-label="Stop generating" title="Stop generating"><Icon name="stop" filled /></button>
          ) : (
            <button
              type="button"
              className="composer-send"
              onClick={() => onSend()}
              disabled={readOnly || !message.trim()}
              aria-label="Send message"
              title="Send (Enter)"
            ><Icon name="send" /></button>
          )}
        </div>
      </div>
      {recording && <button type="button" className="cancel-recording" onClick={onCancelRecording}>Cancel recording</button>}
      <div className="composer-hint">
        {publicMode ? (
          <>
            {usage && <QuotaMeter used={usage.messages_used} limit={usage.messages_limit} />}
            <span>
              Enter to send · NEXUS can make mistakes
              {maxChars && message.length > maxChars * 0.8 ? ` · ${message.length}/${maxChars} characters` : ""}
            </span>
          </>
        ) : (
          <span><kbd>Enter</kbd> send · <kbd>Shift</kbd>+<kbd>Enter</kbd> new line · approvals guard every write</span>
        )}
      </div>
    </div>
  );
}

// Daily guest allowance drawn as a ruled tally, one tick per message.
function QuotaMeter({ used, limit }) {
  const left = Math.max(0, limit - used);
  const ticks = Math.min(limit, 40);
  const filled = Math.round((Math.min(used, limit) / Math.max(limit, 1)) * ticks);
  return (
    <span className="quota" role="meter" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={left} aria-label="Messages left today">
      <span className="quota-ticks" aria-hidden="true">
        {Array.from({ length: ticks }, (_, index) => <i key={index} className={index < filled ? "used" : ""} />)}
      </span>
      <span className="quota-label">{left} of {limit} left today</span>
    </span>
  );
}

function ChatPage({
  messages, models, selectedModel, setSelectedModel, projects,
  message, setMessage, onSend, onStop, onKeyDown, loading,
  recording, onRecord, onStopRecording, onCancelRecording,
  onDelete, onPin, onProject, onIntegrate,
  publicMode = false, readOnly = false, usage = null, limits = null, onOpenSidebar,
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
    publicMode, usage, maxChars: limits?.max_message_chars, readOnly,
  };

  return (
    <section className="chat-page">
      <header className="chat-topbar">
        {messages.length > 0 && <h1 className="sr-only">Conversation</h1>}
        {onOpenSidebar && <button type="button" className="btn small conversations-toggle" onClick={onOpenSidebar}>Conversations</button>}
        <ModelPicker models={models} value={selectedModel} onChange={setSelectedModel} />
      </header>

      {messages.length === 0 ? (
        <div className="chat-welcome">
          <h1>{publicMode ? "Ask NEXUS anything" : "New conversation"}</h1>
          <p className="chat-welcome-sub">{publicMode ? "Free AI chat. No sign-up needed." : "Ask a question or hand over a task. Anything that writes, sends or runs with privileges waits for your sign-off."}</p>
          <Composer {...composerProps} centered />
          {publicMode && (
            <p className="public-notice">
              Free public chat · no sign-up · please don't share passwords or personal data ·
              chats are deleted after {limits?.retention_days ?? 30} days without activity ·{" "}
              <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a>
            </p>
          )}
          <ul className="suggestions" aria-label="Starting points">
            {(publicMode ? PUBLIC_SUGGESTIONS : SUGGESTIONS).map((item) => (
              <li key={item.title}>
                <button type="button" disabled={readOnly} onClick={() => onSend(item.prompt)}>
                  <strong>{item.title}</strong>
                  <span>{item.prompt}</span>
                  <Icon name="chevron" size={16} />
                </button>
              </li>
            ))}
          </ul>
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
                publicMode={publicMode}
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
