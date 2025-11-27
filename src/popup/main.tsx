import React from "react";
import { createRoot } from "react-dom/client";
import { MessageType } from "../libs/messages";

const root = createRoot(document.getElementById("root")!);

const App = () => {
  const openOptions = () => {
    chrome.runtime.openOptionsPage();
  };

  const triggerTranslate = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: MessageType.TRIGGER_TRANSLATION });
      }
    });
  };

  return (
    <div style={styles.container}>
      <h2 style={{ margin: 0 }}>Never Miss a Word</h2>
      <p style={{ marginTop: 4, color: "#6b7280" }}>Translate & save vocab</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
        <button style={styles.primaryBtn} onClick={triggerTranslate}>
          Translate selection (Alt+T)
        </button>
        <button style={styles.secondaryBtn} onClick={openOptions}>
          Open settings / vocab
        </button>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    minWidth: 260,
    padding: 16,
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
  },
  primaryBtn: {
    padding: "10px 12px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: 700,
  },
  secondaryBtn: {
    padding: "10px 12px",
    background: "#111827",
    color: "#f9fafb",
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    fontWeight: 600,
  },
};

root.render(<App />);
