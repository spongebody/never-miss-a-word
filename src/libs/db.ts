import Dexie, { Table } from "dexie";
import { TagRecord, VocabItem, VocabQuery } from "./types";

class VocabDatabase extends Dexie {
  vocab_items!: Table<VocabItem, string>;
  tags!: Table<TagRecord, string>;

  constructor() {
    super("never-miss-a-word");
    this.version(1).stores({
      vocab_items: "id, type, source_text, translation, *tags, meta.created_at",
    });
    this.version(2).stores({
      vocab_items: "id, type, source_text, translation, *tags, meta.created_at",
      tags: "id, name, created_at",
    });
  }
}

export const db = new VocabDatabase();

function ensureId(): string {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export async function addVocabItemLocal(item: VocabItem): Promise<VocabItem> {
  const entry: VocabItem = {
    ...item,
    id: item.id ?? ensureId(),
    is_deleted: false,
    sync_status: "local_only",
    meta: item.meta ?? { created_at: Date.now() },
  };
  await db.vocab_items.put(entry);
  return entry;
}

export interface QueryResult {
  items: VocabItem[];
  total: number;
}

export async function queryVocabItems(query: VocabQuery): Promise<QueryResult> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  const searchLower = query.search?.trim().toLowerCase();
  const tagFilters = query.tags?.map((t) => t.trim().toLowerCase()).filter(Boolean);
  const typeFilter = query.type;

  let collection = db.vocab_items.filter((item) => !item.is_deleted);
  if (searchLower) {
    collection = collection.filter((item) => {
      return (
        item.source_text.toLowerCase().includes(searchLower) ||
        item.translation.toLowerCase().includes(searchLower)
      );
    });
  }
  if (typeFilter) {
    collection = collection.filter((item) => item.type === typeFilter);
  }
  if (tagFilters && tagFilters.length > 0) {
    collection = collection.filter((item) => {
      const tags = (item.tags ?? []).map((t) => t.toLowerCase());
      return tagFilters.every((t) => tags.includes(t));
    });
  }

  const total = await collection.count();
  const sorted = await collection.sortBy("meta.created_at");
  const ordered = sorted.reverse();
  const start = (page - 1) * pageSize;
  const items = ordered.slice(start, start + pageSize);

  return { items, total };
}

export async function softDeleteVocabItems(ids: string[]): Promise<void> {
  await db.vocab_items.where("id").anyOf(ids).modify((item) => {
    item.is_deleted = true;
    item.sync_status = "local_only";
  });
}

export async function updateVocabItems(ids: string[], patch: Partial<VocabItem>): Promise<void> {
  await db.vocab_items.where("id").anyOf(ids).modify((item) => {
    Object.assign(item, patch);
    item.sync_status = "local_only";
  });
}

export async function listAllTags(): Promise<string[]> {
  const tags = await db.tags.toArray();
  return tags
    .map((t) => t.name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
}

export async function createTag(name: string): Promise<TagRecord> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Tag name cannot be empty");
  const existing = await db.tags.where("name").equals(trimmed).first();
  if (existing) return existing;
  const record: TagRecord = { id: ensureId(), name: trimmed, created_at: Date.now() };
  await db.tags.put(record);
  return record;
}

export async function deleteTag(name: string): Promise<void> {
  await db.tags.where("name").equals(name).delete();
  // remove tag from vocab items
  await db.vocab_items.filter((item) => (item.tags ?? []).includes(name)).modify((item) => {
    item.tags = (item.tags ?? []).filter((t) => t !== name);
    item.sync_status = "local_only";
  });
}

export async function renameTag(oldName: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed) throw new Error("Tag name cannot be empty");
  const existing = await db.tags.where("name").equals(oldName).first();
  if (!existing) throw new Error("Tag not found");
  // upsert new tag
  await createTag(trimmed);
  // remove old tag record
  await db.tags.where("name").equals(oldName).delete();
  // update vocab items
  await db.vocab_items.filter((item) => (item.tags ?? []).includes(oldName)).modify((item) => {
    const tags = item.tags ?? [];
    const replaced = tags.map((t) => (t === oldName ? trimmed : t));
    item.tags = Array.from(new Set(replaced));
    item.sync_status = "local_only";
  });
}

export async function exportAllVocab(): Promise<VocabItem[]> {
  return db.vocab_items.filter((item) => !item.is_deleted).toArray();
}
