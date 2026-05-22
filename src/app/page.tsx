"use client";

import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Home() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function handleSubmit() {
    if (!input.trim() || loading) return;
    setLoading(true); setOutput("");
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: input }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error("Failed");
      const reader = res.body?.getReader();
      const dec = new TextDecoder();
      let text = "";
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        setOutput(text);
      }
    } catch (err: any) {
      if (err.name !== "AbortError") setOutput("Error: " + err.message);
    } finally { setLoading(false); abortRef.current = null; }
  }

  function handleStop() { abortRef.current?.abort(); setLoading(false); }

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{ padding: "1.25rem 2rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: "1rem" }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: 700, color: "white" }}>S</div>
        <div>
          <h1 style={{ fontSize: "1.2rem", fontWeight: 700 }}>SQLGen AI</h1>
          <p style={{ fontSize: "0.8rem", color: "var(--muted)" }}>Natural Language to SQL &bull; Powered by MiMo V2.5</p>
        </div>
      </header>
      <div style={{ flex: 1, maxWidth: 860, width: "100%", margin: "0 auto", padding: "2rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Describe what data you need (e.g., 'Find all users who signed up last month')..." rows={5}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(); }}
            style={{ width: "100%", padding: "1rem", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--fg)", fontSize: "0.95rem", resize: "vertical", outline: "none" }}
          />
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <button onClick={loading ? handleStop : handleSubmit} disabled={!input.trim() && !loading}
              style={{ padding: "0.7rem 2rem", background: loading ? "#ef4444" : "var(--accent)", color: "white", border: "none", borderRadius: 10, fontSize: "0.95rem", fontWeight: 600, cursor: (!input.trim() && !loading) ? "not-allowed" : "pointer", opacity: (!input.trim() && !loading) ? 0.5 : 1 }}
            >
              {loading ? "⏹ Stop" : "▶ Generate"}
            </button>
            <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>Ctrl+Enter</span>
          </div>
        </div>
        {output && (
          <div style={{ padding: "1.5rem", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, lineHeight: 1.7, fontSize: "0.95rem" }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown>
            {loading && <span style={{ animation: "blink 1s infinite" }}>▋</span>}
          </div>
        )}
      </div>
      <footer style={{ padding: "1rem", borderTop: "1px solid var(--border)", textAlign: "center", fontSize: "0.75rem", color: "var(--muted)" }}>
        Built with Xiaomi MiMo V2.5 &bull; Next.js 15
      </footer>
      <style>{`@keyframes blink { 0%,50%{opacity:1} 51%,100%{opacity:0} }`}</style>
    </main>
  );
}