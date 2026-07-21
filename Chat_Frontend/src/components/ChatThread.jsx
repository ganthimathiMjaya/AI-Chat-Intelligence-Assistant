import React, { useRef, useEffect, useState } from "react";
import ProgressBar from "devextreme-react/progress-bar";

function EvidencePill({ source, onToggle, open }) {
  return (
    <div className="evidence-pill" onClick={onToggle}>
      <span>
        {source.source} · #{source.chunkIndex}
      </span>
      <ProgressBar
        className="score-bar"
        min={0}
        max={100}
        value={Math.round(source.score * 100)}
        showStatus={false}
      />
    </div>
  );
}

function AssistantMessage({ answer, sources }) {
  const [openIdx, setOpenIdx] = useState(null);
  const noAnswer = !sources || sources.length === 0;

  return (
    <div className="msg assistant">
      <div className="avatar">AI</div>
      <div className="bubble-wrap">
        <div className={`bubble ${noAnswer ? "no-answer" : ""}`}>{answer}</div>

        {sources && sources.length > 0 && (
          <div className="evidence-row">
            {sources.map((s, i) => (
              <EvidencePill
                key={i}
                source={s}
                open={openIdx === i}
                onToggle={() => setOpenIdx(openIdx === i ? null : i)}
              />
            ))}
          </div>
        )}

        {sources && openIdx !== null && sources[openIdx] && (
          <div className="evidence-card">
            <div className="evidence-card-head">
              <span>
                {sources[openIdx].source} — chunk {sources[openIdx].chunkIndex}
              </span>
              <span>match {(sources[openIdx].score * 100).toFixed(1)}%</span>
            </div>
            <p>"{sources[openIdx].excerpt}"</p>
          </div>
        )}
      </div>
    </div>
  );
}

function UserMessage({ text }) {
  return (
    <div className="msg user">
      <div className="avatar">You</div>
      <div className="bubble">{text}</div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="msg assistant">
      <div className="avatar">AI</div>
      <div className="bubble">
        <div className="typing">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
  );
}

export default function ChatThread({ messages, isTyping }) {
  const threadRef = useRef(null);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <div className="thread" ref={threadRef}>
      {messages.length === 0 && !isTyping && (
        <div className="empty-state">
          <h2>Nothing asked yet</h2>
          <p>
            Upload a document on the left, then ask anything about it. Every answer comes with
            the exact passage it was drawn from.
          </p>
        </div>
      )}

      {messages.map((m, i) =>
        m.role === "user" ? (
          <UserMessage key={i} text={m.text} />
        ) : (
          <AssistantMessage key={i} answer={m.text} sources={m.sources} />
        )
      )}

      {isTyping && <TypingIndicator />}
    </div>
  );
}
