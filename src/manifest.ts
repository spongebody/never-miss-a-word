import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "Never Miss a Word",
  description: "Translate selected text and save vocab locally with a floating window.",
  version: "0.1.0",
  action: {
    default_popup: "src/popup/index.html",
  },
  options_page: "src/options/index.html",
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/content-scripts/index.tsx"],
      run_at: "document_end",
    },
  ],
  permissions: [
    "activeTab",
    "scripting",
    "contextMenus",
    "storage",
    "clipboardWrite",
    "notifications",
  ],
  host_permissions: ["<all_urls>"],
  commands: {
    translate_selection: {
      suggested_key: {
        default: "Alt+T",
      },
      description: "Translate current selection",
    },
  },
});
