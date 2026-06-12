import { useState, useRef, useEffect } from 'react'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface Source {
  filename: string
  chunk_index: number
  score: number
}

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
  sources?: Source[]
  error?: boolean
}

const SUGGESTIONS = [
  'What are the key concepts covered in this document?',
  'Summarize the main points.',
  'What does the document say about scalability?',
]

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const idRef = useRef(0)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const ask = async (question: string) => {
    if (!question.trim() || loading) return
    const q = question.trim()
    setInput('')
    setLoading(true)

    const userMsg: Message = { id: idRef.current++, role: 'user', text: q }
    setMessages(prev => [...prev, userMsg])

    try {
      const res = await fetch(`${API}/query/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessages(prev => [...prev, {
          id: idRef.current++,
          role: 'assistant',
          text: data.answer,
          sources: data.sources,
        }])
      } else {
        setMessages(prev => [...prev, {
          id: idRef.current++,
          role: 'assistant',
          text: data.detail || 'Something went wrong.',
          error: true,
        }])
      }
    } catch {
      setMessages(prev => [...prev, {
        id: idRef.current++,
        role: 'assistant',
        text: 'Could not reach the backend. Is it running?',
        error: true,
      }])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      ask(input)
    }
  }

  return (
    <section className="chat">
      {/* Messages area */}
      <div className="messages">
        {messages.length === 0 && (
          <div className="welcome">
            <div className="welcome-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01"/>
              </svg>
            </div>
            <h2>Ask your documents</h2>
            <p>Upload a file on the left, then ask anything about its contents.</p>
            <div className="suggestions">
              {SUGGESTIONS.map(s => (
                <button key={s} className="suggestion" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`msg ${msg.role}`}>
            <div className="bubble">
              {msg.role === 'assistant' && (
                <div className="msg-label">
                  <span className={`dot ${msg.error ? 'err' : 'ok'}`} />
                  {msg.error ? 'Error' : 'Answer'}
                </div>
              )}
              <div className="msg-text">{msg.text}</div>
              {msg.sources && msg.sources.length > 0 && (
                <div className="sources">
                  <div className="sources-label">Sources</div>
                  <div className="source-chips">
                    {msg.sources.map((s, i) => (
                      <div key={i} className="chip">
                        <span className="chip-file">{s.filename}</span>
                        <span className="chip-meta">chunk {s.chunk_index} · {(s.score * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg assistant">
            <div className="bubble">
              <div className="msg-label"><span className="dot thinking" />Thinking</div>
              <div className="thinking-dots">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="input-area">
        <div className="input-wrap">
          <textarea
            ref={inputRef}
            className="input"
            placeholder="Ask a question about your documents…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            disabled={loading}
          />
          <button
            className="send-btn"
            onClick={() => ask(input)}
            disabled={!input.trim() || loading}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
        <div className="input-hint">Enter to send · Shift+Enter for new line</div>
      </div>

      <style jsx>{`
        .chat {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: var(--bg);
        }
        .messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px 0;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .welcome {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          flex: 1;
          text-align: center;
          padding: 40px 24px;
          gap: 12px;
          margin: auto;
          max-width: 480px;
        }
        .welcome-icon { color: var(--accent); opacity: .7; }
        .welcome h2 { font-size: 20px; font-weight: 600; letter-spacing: -.3px; }
        .welcome p { color: var(--muted); font-size: 14px; }
        .suggestions { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-top: 8px; }
        .suggestion {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 14px;
          color: var(--text);
          font-size: 13px;
          text-align: left;
          transition: border-color .15s, background .15s;
        }
        .suggestion:hover { border-color: var(--accent); background: var(--accent-dim); }
        .msg {
          padding: 0 24px;
          display: flex;
        }
        .msg.user { justify-content: flex-end; }
        .msg.assistant { justify-content: flex-start; }
        .bubble {
          max-width: 72%;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .msg.user .bubble {
          background: var(--accent);
          color: #fff;
          padding: 10px 14px;
          border-radius: 14px 14px 4px 14px;
          font-size: 14px;
        }
        .msg.assistant .bubble {
          background: var(--surface);
          border: 1px solid var(--border);
          padding: 12px 16px;
          border-radius: 4px 14px 14px 14px;
          font-size: 14px;
        }
        .msg-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: .07em;
          color: var(--muted);
        }
        .dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: var(--green);
        }
        .dot.err { background: var(--red); }
        .dot.thinking {
          background: var(--accent);
          animation: pulse 1.2s ease-in-out infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.3} }
        .msg-text { line-height: 1.65; white-space: pre-wrap; }
        .sources { border-top: 1px solid var(--border); padding-top: 10px; }
        .sources-label { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin-bottom: 6px; }
        .source-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .chip {
          display: flex;
          flex-direction: column;
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 5px 9px;
          gap: 1px;
        }
        .chip-file { font-size: 11px; font-weight: 500; color: var(--accent); font-family: var(--mono); }
        .chip-meta { font-size: 10px; color: var(--muted); font-family: var(--mono); }
        .thinking-dots {
          display: flex;
          gap: 5px;
          align-items: center;
          padding: 4px 0;
        }
        .thinking-dots span {
          width: 7px; height: 7px;
          background: var(--accent);
          border-radius: 50%;
          animation: bounce .9s ease-in-out infinite;
          opacity: .5;
        }
        .thinking-dots span:nth-child(2) { animation-delay: .15s; }
        .thinking-dots span:nth-child(3) { animation-delay: .3s; }
        @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px); opacity:1} }
        .input-area {
          border-top: 1px solid var(--border);
          padding: 16px 24px 12px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex-shrink: 0;
        }
        .input-wrap {
          display: flex;
          gap: 10px;
          align-items: flex-end;
          background: var(--surface);
          border: 1px solid var(--border2);
          border-radius: 12px;
          padding: 10px 12px;
          transition: border-color .15s;
        }
        .input-wrap:focus-within { border-color: var(--accent); }
        .input {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 14px;
          resize: none;
          line-height: 1.5;
          max-height: 120px;
          overflow-y: auto;
        }
        .input::placeholder { color: var(--muted); }
        .input:disabled { opacity: .5; }
        .send-btn {
          background: var(--accent);
          border: none;
          border-radius: 8px;
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
          transition: opacity .15s, transform .1s;
        }
        .send-btn:hover:not(:disabled) { opacity: .85; transform: translateY(-1px); }
        .send-btn:disabled { opacity: .35; cursor: default; }
        .input-hint { font-size: 11px; color: var(--muted); padding-left: 4px; }
      `}</style>
    </section>
  )
}
