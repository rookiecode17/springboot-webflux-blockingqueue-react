// src/App.jsx
import React, { useEffect, useRef, useState } from 'react';

function App() {
  const [messages, setMessages] = useState([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef(null);
  const sourceRef = useRef(null);
  const scrollTimeoutRef = useRef(null);

  const startStream = () => {
    if (sourceRef.current) return;

    fetch('/start', { method: 'GET' });
    const source = new EventSource('/data');
    sourceRef.current = source;

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        setMessages(prev => {
          const updated = [...prev, parsed];
          return updated.slice(-100);
        });
      } catch (err) {
        console.error('JSON parse error:', err);
      }
    };

    source.onerror = (err) => {
      console.error('SSE error:', err);
      source.close();
      sourceRef.current = null;
    };

    setStreaming(true);
  };

  const stopStream = () => {
    fetch('/stop', { method: 'GET' });
    if (sourceRef.current) {
      sourceRef.current.close();
      sourceRef.current = null;
    }
    setStreaming(false);
  };

  useEffect(() => {
    if (autoScroll) {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 400);
    }
  }, [messages, autoScroll]);

  return (
    <div style={{ margin: 0, padding: 0, fontFamily: 'Arial' }}>
      <h2 style={{ margin: 0, padding: '10px 20px 0 20px', textAlign: 'left' }}>📰 Live Wikipedia Changes (via Queue)</h2>

      <div style={{ margin: '10px 20px' }}>
        <button onClick={startStream} disabled={streaming} style={{ marginRight: '10px' }}>
          ▶ Start
        </button>
        <button onClick={stopStream} disabled={!streaming} style={{ marginRight: '10px' }}>
          ⏹ Stop
        </button>
        <button onClick={() => setAutoScroll(prev => !prev)}>
          {autoScroll ? '⏸ Pause Auto-Scroll' : '▶ Resume Auto-Scroll'}
        </button>
      </div>

      <div style={{ maxHeight: '600px', margin: '0 20px',
        overflowY: 'auto',
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '10px',
        background: '#f9f9f9'
      }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              marginBottom: '12px',
              padding: '10px',
              borderRadius: '6px',
              background: '#fff',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
            }}
          >
            <div><strong>🧑 User:</strong> {msg.user}</div>
            <div><strong>📝 Title:</strong> <a href={msg.title_url} target="_blank" rel="noreferrer">{msg.title}</a></div>
            <div><strong>💬 Comment:</strong> {msg.comment}</div>
            <div><strong>⏱ Time:</strong> {new Date(msg.meta.dt).toLocaleString()}</div>
            <div><strong>🌐 Wiki:</strong> {msg.meta.domain}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

export default App;
