import React, { useMemo, useState } from "react";
import { MessageType } from "../libs/messages";
import { sendMessage } from "../libs/runtime";

interface TagsTabProps {
  onRefresh: () => void;
  allTags: string[];
}

export const TagsTab: React.FC<TagsTabProps> = ({ onRefresh, allTags }) => {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");

  const saveTags = async () => {
    setStatus("保存中...");
    try {
      await sendMessage({
        type: MessageType.CREATE_TAG,
        name: input,
      });
      setStatus("已保存");
      setInput("");
      onRefresh();
    } catch (err: any) {
      setStatus(err?.message ?? "保存失败");
    }
  };

  const handleDelete = async (name: string) => {
    setStatus("删除中...");
    try {
      await sendMessage({ type: MessageType.DELETE_TAG, name });
      setStatus("已删除");
      onRefresh();
    } catch (err: any) {
      setStatus(err?.message ?? "删除失败");
    }
  };

  const handleRename = async () => {
    if (!renameFrom || !renameTo) return;
    setStatus("重命名中...");
    try {
      await sendMessage({ type: MessageType.RENAME_TAG, oldName: renameFrom, newName: renameTo });
      setStatus("已重命名");
      setRenameFrom("");
      setRenameTo("");
      onRefresh();
    } catch (err: any) {
      setStatus(err?.message ?? "重命名失败");
    }
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ color: "#4b5563" }}>当前标签：</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {allTags.map((tag) => (
          <span key={tag} style={styles.tag}>
            {tag}
          </span>
        ))}
        {allTags.length === 0 && <span style={{ color: "#9ca3af" }}>暂无标签</span>}
      </div>
      <div style={{ color: "#4b5563", marginTop: 4 }}>批量设置标签（输入 ID 列表，逗号分隔）</div>
      <input
        style={styles.input}
        placeholder="新增标签名称"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button style={styles.primaryBtn} onClick={saveTags} disabled={!input.trim()}>
        新增标签
      </button>
      <div style={{ display: "grid", gap: 6, gridTemplateColumns: "1fr 1fr auto" }}>
        <select style={styles.input} value={renameFrom} onChange={(e) => setRenameFrom(e.target.value)}>
          <option value="">选择要重命名的标签</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          style={styles.input}
          placeholder="新名称"
          value={renameTo}
          onChange={(e) => setRenameTo(e.target.value)}
        />
        <button style={styles.primaryBtn} onClick={handleRename} disabled={!renameFrom || !renameTo}>
          重命名
        </button>
      </div>
      {allTags.map((tag) => (
        <div key={tag} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{tag}</span>
          <button style={styles.dangerBtn} onClick={() => handleDelete(tag)}>
            删除
          </button>
        </div>
      ))}
      {status && <div style={{ color: "#4b5563" }}>{status}</div>}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #d1d5db",
    width: "100%",
  },
  primaryBtn: {
    padding: "12px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 12,
    cursor: "pointer",
    fontWeight: 700,
  },
  tag: {
    display: "inline-block",
    background: "#e5e7eb",
    color: "#1f2937",
    borderRadius: 999,
    padding: "4px 8px",
    fontSize: 12,
  },
  dangerBtn: {
    padding: "8px 10px",
    background: "#dc2626",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 700,
  },
};
