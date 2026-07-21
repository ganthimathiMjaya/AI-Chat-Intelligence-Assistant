import React, { useState, useEffect, useCallback } from "react";
import Button from "devextreme-react/button";
import Sidebar from "./components/Sidebar.jsx";
import ChatThread from "./components/ChatThread.jsx";
import Composer from "./components/Composer.jsx";
import { checkHealth, uploadFiles, askQuestion } from "./api.js";

export default function App() {
  const [apiUp, setApiUp] = useState(null); // null = checking, true/false after first check
  const [docs, setDocs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  const runHealthCheck = useCallback(async () => {
    try {
      const data = await checkHealth();
      setApiUp(true);
      if (data.store && data.store.sources) {
        setDocs((prev) => {
          const known = new Set(data.store.sources);
          const stillPending = prev.filter((d) => d.status !== "ready");
          const ready = data.store.sources.map((name) => {
            const existing = prev.find((d) => d.name === name);
            return { name, chunks: existing?.chunks ?? null, status: "ready" };
          });
          return [...ready, ...stillPending.filter((d) => !known.has(d.name))];
        });
      }
    } catch {
      setApiUp(false);
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
    const interval = setInterval(runHealthCheck, 15000);
    return () => clearInterval(interval);
  }, [runHealthCheck]);

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList);
    const pendingEntries = files.map((f) => ({ name: f.name, chunks: null, status: "pending" }));
    setDocs((prev) => [...prev, ...pendingEntries]);

    try {
      const data = await uploadFiles(files);
      setDocs((prev) =>
        prev.map((d) => {
          const match = data.uploaded.find((u) => u.file === d.name && d.status === "pending");
          if (match) {
            return { ...d, status: match.chunks > 0 ? "ready" : "error", chunks: match.chunks };
          }
          return d;
        })
      );
    } catch (err) {
      console.error("Upload error:", err);
      setDocs((prev) =>
        prev.map((d) => (d.status === "pending" ? { ...d, status: "error" } : d))
      );
    }
  };

  const handleSend = async (question) => {
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setIsTyping(true);

    try {
      const data = await askQuestion(question);
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: "assistant", text: data.answer, sources: data.sources }]);
    } catch (err) {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Something went wrong reaching the backend: ${err.message}`, sources: [] },
      ]);
      console.error("Query error:", err);
    }
  };

  const handleClear = () => setMessages([]);

  return (
    <div className="app">
      <Sidebar apiUp={apiUp} docs={docs} onFilesSelected={handleFilesSelected} />

      <main className="main">
        <div className="topbar">
          <div>
            <h1>Reading room</h1>
            <div className="tagline">Answers are grounded only in what you've uploaded.</div>
          </div>
          <Button text="Clear chat" stylingMode="outlined" onClick={handleClear} />
        </div>

        <ChatThread messages={messages} isTyping={isTyping} />

        <Composer onSend={handleSend} disabled={isTyping} />
      </main>
    </div>
  );
}
