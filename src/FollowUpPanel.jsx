import React, { useEffect, useRef, useState } from "react";
import "./FollowUpPanel.css";

const SUGGESTIONS = [
  "What are the main risks?",
  "Explain this in simple words",
  "What is the future scope?",
];

export default function FollowUpPanel({ apiUrl, title, report, sources, onClose }) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const ask = async (text) => {
    const q = text.trim();
    if (q.length < 2 || loading) return;

    setMessages((old) => [...old, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);

    try {
      const token = sessionStorage.getItem("access_token");
      const response = await fetch(`${apiUrl}/api/follow-up`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: q, title, report, sources }),
      });

      if (!response.ok) throw new Error();

      const data = await response.json();
      setMessages((old) => [...old, { role: "ai", text: data.answer }]);
    } catch {
      setMessages((old) => [
        ...old,
        { role: "error", text: "Could not get an answer. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    ask(question);
  };

  return (
    <aside className="followup-panel">
      <div className="followup-header">
        <div>
          <strong>Ask follow-up</strong>
          <p>{title}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close">✕</button>
      </div>

      <div className="followup-messages">
        {messages.length === 0 &&
          SUGGESTIONS.map((item) => (
            <button
              type="button"
              className="followup-chip"
              key={item}
              onClick={() => ask(item)}
            >
              {item}
            </button>
          ))}

        {messages.map((message, index) => (
          <div key={index} className={`followup-msg followup-${message.role}`}>
            {message.text}
          </div>
        ))}

        {loading && <div className="followup-msg followup-ai">Thinking...</div>}
        <div ref={endRef} />
      </div>

      <form className="followup-form" onSubmit={handleSubmit}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about this report..."
          maxLength={500}
        />
        <button type="submit" disabled={loading || question.trim().length < 2}>
          Send
        </button>
      </form>
    </aside>
  );
}