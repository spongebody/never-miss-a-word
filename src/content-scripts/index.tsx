import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { MessageType } from "../libs/messages";
import { DEFAULT_SETTINGS, getSettings } from "../libs/settings";
import { sendMessage } from "../libs/runtime";
import { TranslationResult, TranslationType } from "../libs/types";
import { matchHotkey } from "./keybinding";

interface SelectionState {
  text: string;
  rect: DOMRect | null;
  context?: string;
}

interface UiState {
  loading: boolean;
  error?: string;
  data?: TranslationResult;
  sourceText?: string;
  contextText?: string;
  position?: { top: number; left: number };
}

const containerId = "never-miss-floating-root";

let lastSelection: SelectionState = { text: "", rect: null };
let root: ReturnType<typeof createRoot> | null = null;

captureSelection();
document.addEventListener("mouseup", captureSelection);
document.addEventListener("keyup", captureSelection);
document.addEventListener("keydown", (e) => {
  if (matchHotkey(e, currentHotkey)) {
    e.preventDefault();
    startTranslation();
  }
});

let currentHotkey = DEFAULT_SETTINGS.hotkey;

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === MessageType.TRIGGER_TRANSLATION) {
    startTranslation();
  }
});

function captureSelection() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) {
    lastSelection = { text: "", rect: null };
    return;
  }
  const text = selection.toString().trim();
  if (!text) {
    lastSelection = { text: "", rect: null };
    return;
  }
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  lastSelection = { text, rect, context: extractContextSentence(selection) };
}

async function startTranslation() {
  captureSelection();
  if (!lastSelection.text) {
    showFloating({ loading: false, error: "Please select text first." });
    return;
  }

  const inferredType: TranslationType =
    lastSelection.text.split(/\s+/).length > 3 ? "sentence" : "word";
  const position = lastSelection.rect
    ? {
        top: lastSelection.rect.bottom + window.scrollY + 6,
        left: lastSelection.rect.left + window.scrollX,
      }
    : undefined;

  showFloating({
    loading: true,
    sourceText: lastSelection.text,
    contextText: lastSelection.context,
    position,
  });

  try {
    const response = await sendMessage({
      type: MessageType.LLM_TRANSLATE,
      text: lastSelection.text,
      translationType: inferredType,
      contextText: lastSelection.context,
    });

    if (!response?.success) {
      showFloating({
        loading: false,
        error: response?.error ?? "Translation failed, please try again.",
        sourceText: lastSelection.text,
        position,
      });
      return;
    }

    showFloating({
      loading: false,
      data: response.result as TranslationResult,
      sourceText: lastSelection.text,
      contextText: lastSelection.context,
      position,
    });
  } catch (err: any) {
    showFloating({
      loading: false,
      error: err?.message ?? "Translation failed, please try again.",
      sourceText: lastSelection.text,
      position,
    });
  }
}

function showFloating(state: UiState) {
  let host = document.getElementById(containerId);
  if (!host) {
    host = document.createElement("div");
    host.id = containerId;
    document.body.appendChild(host);
  }

  if (!root) {
    const shadow = host.attachShadow({ mode: "open" });
    const mount = document.createElement("div");
    shadow.appendChild(styleTag());
    shadow.appendChild(mount);
    root = createRoot(mount);

    document.addEventListener("mousedown", (ev) => {
      const path = ev.composedPath();
      if (!path.includes(host) && !path.includes(shadow as any)) {
        root?.render(<></>);
      }
    });
  }

  root.render(<FloatingCard {...state} />);
}

function styleTag() {
  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .nmw-card {
      font-family: "Inter", system-ui, -apple-system, sans-serif;
      min-width: 260px;
      max-width: 380px;
      background: #111827;
      color: #e5e7eb;
      border-radius: 12px;
      box-shadow: 0 12px 40px rgba(0,0,0,0.35);
      padding: 12px 14px;
      position: absolute;
      z-index: 2147483647;
      animation: fadeIn 120ms ease-out;
      border: 1px solid rgba(255,255,255,0.08);
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .nmw-section { margin-bottom: 10px; }
    .nmw-label { font-size: 11px; letter-spacing: 0.04em; color: #9ca3af; text-transform: uppercase; }
    .nmw-text { font-size: 15px; line-height: 1.5; margin-top: 2px; word-break: break-word; }
    .nmw-actions { display: flex; gap: 8px; }
    .nmw-loading { display: inline-flex; align-items: center; gap: 8px; }
    .nmw-dot { width: 6px; height: 6px; border-radius: 50%; background: #93c5fd; animation: nmwBlink 1s infinite ease-in-out; }
    .nmw-dot:nth-child(2) { animation-delay: 0.15s; }
    .nmw-dot:nth-child(3) { animation-delay: 0.3s; }
    @keyframes nmwBlink { 0%, 80%, 100% { opacity: 0.3; } 40% { opacity: 1; } }
    button {
      cursor: pointer;
      border: none;
      border-radius: 8px;
      padding: 8px 10px;
      font-weight: 600;
      background: #2563eb;
      color: #fff;
      flex: 1;
      box-shadow: 0 10px 30px rgba(37,99,235,0.35);
    }
    button.secondary {
      background: #1f2937;
      color: #e5e7eb;
      box-shadow: none;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .nmw-pill {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(255,255,255,0.06);
      margin-right: 6px;
      font-size: 12px;
    }
    .nmw-error { color: #f87171; font-size: 13px; }
    .nmw-row { display: flex; flex-direction: column; gap: 6px; }
  `;
  return style;
}

const FloatingCard: React.FC<UiState> = ({
  loading,
  error,
  data,
  sourceText,
  contextText,
  position,
}) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s);
      currentHotkey = s.hotkey || DEFAULT_SETTINGS.hotkey;
    });
  }, []);

  useEffect(() => {
    setStatus("");
  }, [data?.type, sourceText, loading, error]);

  const style = useMemo<React.CSSProperties>(
    () => ({
      top: position?.top ?? 12 + window.scrollY,
      left: position?.left ?? 12 + window.scrollX,
    }),
    [position],
  );

  if (!loading && !error && !data) return null;

  const handleCopy = async () => {
    if (!data) return;
    const textToCopy =
      data.type === "word"
        ? data.translation
        : data.sentence_translation_natural ?? data.sentence_translation_literal ?? "";
    try {
      await navigator.clipboard.writeText(textToCopy ?? "");
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
  };

  const handleAdd = async () => {
    if (!data || !sourceText) return;
    setStatus("Saving...");
    const response = await sendMessage({
      type: MessageType.ADD_VOCAB_ITEM,
      sourceText,
      result: data,
    });
    if (response?.success) {
      setStatus("Added to vocab");
    } else {
      setStatus("Save failed");
    }
  };

  return (
    <div
      className="nmw-card"
      style={style}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {loading && (
        <div className="nmw-loading">
          <span className="nmw-text">Translating</span>
          <span className="nmw-dot" />
          <span className="nmw-dot" />
          <span className="nmw-dot" />
        </div>
      )}
      {error && <div className="nmw-error">{error}</div>}
      {!loading && data && (
        <div className="nmw-row">
          <div className="nmw-section">
            <div className="nmw-label">Original</div>
            <div className="nmw-text">{sourceText}</div>
          </div>
          <div className="nmw-section">
            <div className="nmw-label">Translation</div>
            <div className="nmw-text">
              {data.type === "word"
                ? data.translation
                : data.sentence_translation_natural ?? data.sentence_translation_literal}
            </div>
          </div>
          {sourceText && (
            <div className="nmw-section">
              <div className="nmw-label">Context</div>
              <div className="nmw-text" style={{ color: "#9ca3af" }}>
                {contextText ?? sourceText}
              </div>
            </div>
          )}
          {data.type === "word" && settings.showPhonetic && data.phonetic && (
            <div className="nmw-section">
              <div className="nmw-pill">{data.phonetic}</div>
            </div>
          )}
          {data.type === "word" && settings.showDefinition && data.definition_en && (
            <div className="nmw-section">
              <div className="nmw-label">Definition</div>
              <div className="nmw-text">{data.definition_en}</div>
            </div>
          )}
          {data.type === "word" &&
            settings.showExample &&
            data.context_sentence &&
            data.context_sentence_translation && (
              <div className="nmw-section">
                <div className="nmw-label">Example</div>
                <div className="nmw-text">{data.context_sentence}</div>
                <div className="nmw-text" style={{ color: "#9ca3af" }}>
                  {data.context_sentence_translation}
                </div>
              </div>
            )}
          {data.type === "sentence" && data.keywords && data.keywords.length > 0 && (
            <div className="nmw-section">
              <div className="nmw-label">Keywords</div>
              <div>
                {data.keywords.map((kw) => (
                  <span key={kw.word} className="nmw-pill">
                    {kw.word}
                    {kw.translation ? ` · ${kw.translation}` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="nmw-actions">
            <button onClick={handleAdd}>Add to vocab</button>
            <button className="secondary" onClick={handleCopy}>
              Copy
            </button>
          </div>
          {status && (
            <div className="nmw-text" style={{ fontSize: 12, color: "#9ca3af" }}>
              {status}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function extractContextSentence(selection: Selection): string | undefined {
  const range = selection.getRangeAt(0);
  const container = findReadableContainer(range.commonAncestorContainer);
  if (!container) return undefined;
  const text = (container as HTMLElement).innerText ?? container.textContent ?? "";
  if (!text) return undefined;
  const normalized = text.replace(/\s+/g, " ").trim();
  const selected = selection.toString().trim();
  if (!selected) return undefined;
  const idx = normalized.toLowerCase().indexOf(selected.toLowerCase());
  if (idx === -1) return undefined;
  const boundaries = /[\\.!?。！？]/;
  let start = idx;
  while (start > 0 && !boundaries.test(normalized[start - 1])) {
    start--;
  }
  let end = idx + selected.length;
  while (end < normalized.length && !boundaries.test(normalized[end])) {
    end++;
  }
  const sentence = normalized.slice(start, end).trim();
  if (sentence) return sentence;
  return normalized
    .slice(Math.max(0, idx - 80), Math.min(normalized.length, idx + selected.length + 80))
    .trim();
}

function findReadableContainer(node: Node | null): HTMLElement | null {
  let current: Node | null = node;
  while (current) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const el = current as HTMLElement;
      if (el.innerText && el.innerText.trim().length > 0) return el;
    }
    current = current.parentNode;
  }
  return document.body;
}
