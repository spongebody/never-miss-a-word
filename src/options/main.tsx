import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { MessageType } from "../libs/messages";
import { DEFAULT_SETTINGS, getSettings, saveSettings } from "../libs/settings";
import { sendMessage } from "../libs/runtime";
import { VocabItem } from "../libs/types";
import { TagsTab } from "./tags-tab";

type Tab = "llm" | "display" | "vocab" | "tags";

const root = createRoot(document.getElementById("root")!);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("llm");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [tagFilter, setTagFilter] = useState("");
  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const pageCount = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);
  const [typeFilter, setTypeFilter] = useState<"" | "word" | "sentence">("");
  const [bulkTagInput, setBulkTagInput] = useState("");
  const [allTags, setAllTags] = useState<string[]>([]);
  const [exportFormat, setExportFormat] = useState<"json" | "csv">("json");

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  useEffect(() => {
    if (activeTab === "vocab") {
      loadVocab();
    }
  }, [activeTab, page, search, tagFilter, typeFilter]);

  useEffect(() => {
    loadTags();
  }, []);

  async function loadVocab() {
    const res = await sendMessage({
      type: MessageType.LIST_VOCAB_ITEMS,
      query: { search, page, pageSize, tags: parseTags(tagFilter), type: typeFilter || undefined },
    });
    if (res?.success) {
      setVocab(res.items);
      setTotal(res.total);
      setSelected(new Set());
    }
  }

  async function loadTags() {
    const res = await sendMessage({ type: MessageType.LIST_TAGS });
    if (res?.success) {
      setAllTags(res.tags as string[]);
    }
  }

  async function handleSaveSettings() {
    setSaving(true);
    const saved = await saveSettings(settings);
    setSettings(saved);
    setSaving(false);
  }

  async function handleDeleteSelected() {
    if (selected.size === 0) return;
    await sendMessage({
      type: MessageType.BULK_DELETE_VOCAB,
      ids: Array.from(selected),
    });
    loadVocab();
  }

  async function handleUpdateTags(id: string | undefined, tags: string[]) {
    if (!id) return;
    await sendMessage({
      type: MessageType.UPDATE_VOCAB_ITEMS,
      ids: [id],
      patch: { tags },
    });
    loadVocab();
  }

  async function handleBulkApplyTags() {
    const tagsToAdd = parseTags(bulkTagInput);
    if (selected.size === 0 || tagsToAdd.length === 0) return;
    const updates = Array.from(selected).map((id) => {
      const item = vocab.find((v) => v.id === id);
      const existing = item?.tags ?? [];
      const merged = Array.from(new Set([...existing, ...tagsToAdd]));
      return sendMessage({
        type: MessageType.UPDATE_VOCAB_ITEMS,
        ids: [id],
        patch: { tags: merged },
      });
    });
    await Promise.all(updates);
    setBulkTagInput("");
    loadVocab();
    loadTags();
  }

  async function handleExport() {
    const res = await sendMessage({ type: MessageType.EXPORT_VOCAB });
    if (!res?.success) return;
    const items: VocabItem[] = res.items;
    if (exportFormat === "json") {
      const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
      triggerDownload(blob, "vocab-export.json");
    } else {
      const csv = toCsv(items);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      triggerDownload(blob, "vocab-export.csv");
    }
  }

  const toggleSelect = (id?: string) => {
    if (!id) return;
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={{ margin: 0 }}>Never Miss a Word</h1>
        <p style={{ color: "#6b7280", margin: 0 }}>Local-first translation + vocab</p>
      </header>

      <nav style={styles.tabs}>
        <TabButton label="LLM 设置" active={activeTab === "llm"} onClick={() => setActiveTab("llm")} />
        <TabButton label="翻译与显示" active={activeTab === "display"} onClick={() => setActiveTab("display")} />
        <TabButton label="生词本" active={activeTab === "vocab"} onClick={() => setActiveTab("vocab")} />
        <TabButton label="标签管理" active={activeTab === "tags"} onClick={() => setActiveTab("tags")} />
      </nav>

      <section style={styles.panel}>
        {activeTab === "llm" && (
          <div style={styles.formGrid}>
            <label style={styles.label}>API Key</label>
            <input
              style={styles.input}
              type="password"
              value={settings.apiKey}
              onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
              placeholder="sk-..."
            />
            <label style={styles.label}>Base URL</label>
            <input
              style={styles.input}
              value={settings.baseUrl}
              onChange={(e) => setSettings({ ...settings, baseUrl: e.target.value })}
              placeholder="https://api.openai.com/v1"
            />
            <label style={styles.label}>Model</label>
            <input
              style={styles.input}
              value={settings.model}
              onChange={(e) => setSettings({ ...settings, model: e.target.value })}
              placeholder="gpt-4o-mini"
            />
            <label style={styles.label}>Target language</label>
            <input
              style={styles.input}
              value={settings.targetLang}
              onChange={(e) => setSettings({ ...settings, targetLang: e.target.value })}
              placeholder="zh-CN"
            />
            <label style={styles.label}>翻译快捷键</label>
            <HotkeyInput value={settings.hotkey} onChange={(hotkey) => setSettings({ ...settings, hotkey })} />
            <button style={styles.primaryBtn} onClick={handleSaveSettings} disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </button>
          </div>
        )}

        {activeTab === "display" && (
          <div style={styles.formGrid}>
            <label style={styles.label}>Show phonetic</label>
            <Toggle
              checked={settings.showPhonetic}
              onChange={(checked) => setSettings({ ...settings, showPhonetic: checked })}
            />
            <label style={styles.label}>Show example sentence</label>
            <Toggle
              checked={settings.showExample}
              onChange={(checked) => setSettings({ ...settings, showExample: checked })}
            />
            <label style={styles.label}>Show EN definition</label>
            <Toggle
              checked={settings.showDefinition}
              onChange={(checked) => setSettings({ ...settings, showDefinition: checked })}
            />
            <button style={styles.primaryBtn} onClick={handleSaveSettings} disabled={saving}>
              {saving ? "Saving..." : "Save display options"}
            </button>
          </div>
        )}

        {activeTab === "vocab" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
              <input
                style={{ ...styles.input, flex: 1 }}
                placeholder="Search"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
              />
              <select
                style={{ ...styles.input, width: 200 }}
                value={tagFilter}
                onChange={(e) => {
                  setPage(1);
                  setTagFilter(e.target.value);
                }}
              >
                <option value="">全部标签</option>
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
              <select
                style={{ ...styles.input, width: 160 }}
                value={typeFilter}
                onChange={(e) => {
                  setPage(1);
                  setTypeFilter(e.target.value as any);
                }}
              >
                <option value="">全部类型</option>
                <option value="word">Word</option>
                <option value="sentence">Sentence</option>
              </select>
              <button style={styles.secondaryBtn} onClick={handleDeleteSelected} disabled={selected.size === 0}>
                删除选中
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <input
                style={{ ...styles.input, flex: 1 }}
                placeholder="为选中项追加标签，逗号分隔"
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
              />
              <button style={styles.secondaryBtn} onClick={handleBulkApplyTags} disabled={selected.size === 0}>
                批量追加标签
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center" }}>
              <select
                style={{ ...styles.input, width: 140 }}
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as any)}
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
              </select>
              <button style={styles.secondaryBtn} onClick={handleExport}>
                导出
              </button>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {vocab.map((item) => (
                <VocabCard
                  key={item.id}
                  item={item}
                  selected={item.id ? selected.has(item.id) : false}
                  toggleSelect={toggleSelect}
                  onSaveTags={handleUpdateTags}
                />
              ))}
              {vocab.length === 0 && <div style={{ color: "#6b7280" }}>暂无生词</div>}
            </div>
            <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
              <button style={styles.secondaryBtn} onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>
                Prev
              </button>
              <span>
                Page {page} / {pageCount}
              </span>
              <button
                style={styles.secondaryBtn}
                onClick={() => setPage(Math.min(pageCount, page + 1))}
                disabled={page >= pageCount}
              >
                Next
              </button>
            </div>
          </div>
        )}
        {activeTab === "tags" && <TagsTab onRefresh={() => { loadVocab(); loadTags(); }} allTags={allTags} />}
      </section>
    </div>
  );
};

const TabButton: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({
  label,
  active,
  onClick,
}) => (
  <button
    onClick={onClick}
    style={{
      ...styles.tabBtn,
      background: active ? "#111827" : "#e5e7eb",
      color: active ? "#f9fafb" : "#1f2937",
    }}
  >
    {label}
  </button>
);

const Toggle: React.FC<{ checked: boolean; onChange: (checked: boolean) => void }> = ({ checked, onChange }) => {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{checked ? "On" : "Off"}</span>
    </label>
  );
};

const HotkeyInput: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    setDisplay(value);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const parts: string[] = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.metaKey) parts.push("Meta");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    if (!["Control", "Shift", "Alt", "Meta"].includes(key)) {
      parts.push(key);
    }
    const hotkey = parts.join("+");
    setDisplay(hotkey);
    onChange(hotkey);
  };

  return (
    <input
      style={styles.input}
      value={display}
      placeholder="Press keys (e.g. Alt+T)"
      onKeyDown={handleKeyDown}
      onChange={() => {}}
    />
  );
};

const VocabCard: React.FC<{
  item: VocabItem;
  selected: boolean;
  toggleSelect: (id?: string) => void;
  onSaveTags: (id: string | undefined, tags: string[]) => void;
}> = ({ item, selected, toggleSelect, onSaveTags }) => {
  const [tagInput, setTagInput] = useState(item.tags?.join(", ") ?? "");

  useEffect(() => {
    setTagInput(item.tags?.join(", ") ?? "");
  }, [item.tags, item.id]);

  const saveTags = () => {
    onSaveTags(item.id, parseTags(tagInput));
  };

  return (
    <article style={styles.card}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <input type="checkbox" checked={selected} onChange={() => toggleSelect(item.id)} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={styles.typeBadge}>{item.type === "word" ? "WORD" : "SENTENCE"}</span>
            <div style={{ fontWeight: 700 }}>{item.source_text}</div>
          </div>
          <div style={{ color: "#374151" }}>{item.translation}</div>
          {item.phonetic && <div style={{ color: "#4b5563" }}>Phonetic: {item.phonetic}</div>}
          {item.definition_en && <div style={{ color: "#4b5563" }}>Definition: {item.definition_en}</div>}
          {item.context_sentence && (
            <div style={{ color: "#4b5563" }}>
              Example: {item.context_sentence}
              {item.context_sentence_translation ? ` (${item.context_sentence_translation})` : ""}
            </div>
          )}
          {item.sentence_translation_literal && item.type === "sentence" && (
            <div style={{ color: "#4b5563" }}>Literal: {item.sentence_translation_literal}</div>
          )}
          {item.sentence_translation_natural && item.type === "sentence" && (
            <div style={{ color: "#4b5563" }}>Natural: {item.sentence_translation_natural}</div>
          )}
          {item.keywords && item.keywords.length > 0 && (
            <div style={{ color: "#4b5563" }}>
              Keywords:{" "}
              {item.keywords.map((kw) => (
                <span key={(kw as any).word ?? kw} style={styles.tag}>
                  {typeof kw === "string" ? kw : `${kw.word}${kw.translation ? ` · ${kw.translation}` : ""}`}
                </span>
              ))}
            </div>
          )}
          {item.similar_words && item.similar_words.length > 0 && (
            <div style={{ color: "#4b5563" }}>
              Similar: {item.similar_words.join(", ")}
            </div>
          )}
          {item.meta?.created_at && (
            <div style={{ fontSize: 12, color: "#9ca3af" }}>
              {new Date(item.meta.created_at).toLocaleString()}
            </div>
          )}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {item.tags?.map((tag) => (
              <span key={tag} style={styles.tag}>
                {tag}
              </span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              style={{ ...styles.input, flex: 1 }}
              placeholder="编辑标签，逗号分隔"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
            />
            <button style={styles.secondaryBtn} onClick={saveTags}>
              保存标签
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

function parseTags(input: string): string[] {
  return input
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(items: VocabItem[]): string {
  const headers = [
    "id",
    "type",
    "source_text",
    "translation",
    "word",
    "sentence",
    "phonetic",
    "definition_en",
    "context_sentence",
    "context_sentence_translation",
    "sentence_translation_literal",
    "sentence_translation_natural",
    "keywords",
    "tags",
    "created_at",
  ];
  const escape = (v: any) => {
    if (v === undefined || v === null) return "";
    const str = String(v).replace(/\"/g, '""');
    return `"${str}"`;
  };
  const rows = items.map((item) => {
    const keywords =
      item.keywords?.map((kw: any) => (typeof kw === "string" ? kw : `${kw.word}:${kw.translation ?? ""}`)).join("|") ??
      "";
    return [
      escape(item.id),
      escape(item.type),
      escape(item.source_text),
      escape(item.translation),
      escape(item.word),
      escape(item.sentence),
      escape(item.phonetic),
      escape(item.definition_en),
      escape(item.context_sentence),
      escape(item.context_sentence_translation),
      escape(item.sentence_translation_literal),
      escape(item.sentence_translation_natural),
      escape(keywords),
      escape((item.tags ?? []).join("|")),
      escape(item.meta?.created_at ? new Date(item.meta.created_at).toISOString() : ""),
    ].join(",");
  });
  return [headers.join(","), ...rows].join("\n");
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    padding: 20,
    background: "#f3f4f6",
    minHeight: "100vh",
    color: "#111827",
  },
  header: {
    marginBottom: 12,
  },
  tabs: {
    display: "flex",
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    border: "1px solid #d1d5db",
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: 700,
  },
  panel: {
    background: "#fff",
    borderRadius: 14,
    border: "1px solid #e5e7eb",
    padding: 16,
    boxShadow: "0 12px 30px rgba(0,0,0,0.05)",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "150px 1fr",
    rowGap: 12,
    columnGap: 10,
    alignItems: "center",
  },
  label: { color: "#4b5563", fontWeight: 600 },
  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #d1d5db",
    width: "100%",
  },
  primaryBtn: {
    gridColumn: "1 / span 2",
    padding: "12px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 12,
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
  card: {
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 12,
    background: "#fff",
  },
  typeBadge: {
    display: "inline-block",
    background: "#e0f2fe",
    color: "#075985",
    borderRadius: 8,
    padding: "2px 8px",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.3,
  },
  tag: {
    display: "inline-block",
    background: "#e5e7eb",
    color: "#1f2937",
    borderRadius: 999,
    padding: "4px 8px",
    marginRight: 6,
    fontSize: 12,
  },
};

root.render(<App />);
