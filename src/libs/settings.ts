import { Settings } from "./types";

const DEFAULT_SETTINGS: Settings = {
  apiKey: "",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  targetLang: "zh-CN",
  showPhonetic: true,
  showExample: true,
  showDefinition: true,
  hotkey: "Alt+T",
};

export async function getSettings(): Promise<Settings> {
  const stored = await chrome.storage.sync.get({ settings: DEFAULT_SETTINGS });
  return { ...DEFAULT_SETTINGS, ...(stored.settings as Partial<Settings>) };
}

export async function saveSettings(settings: Partial<Settings>): Promise<Settings> {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  await chrome.storage.sync.set({ settings: merged });
  return merged;
}

export { DEFAULT_SETTINGS };
