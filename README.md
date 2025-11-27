## Never Miss a Word (MVP)

Chrome extension that translates selected text with one LLM provider, shows a floating window, and lets you save items to a local vocab list.

### Scripts

Node 18+ is recommended for Vite 5 and the CRX plugin.

- `npm install`
- `npm run dev` — Vite dev server for extension
- `npm run build` — build the MV3 bundle to `dist/`

### Load the extension

1. Run `npm install` then `npm run build`.
2. In Chrome, visit `chrome://extensions`, enable Developer Mode.
3. Click **Load unpacked** and select the generated `dist` folder.

### Usage

- Select text on any page and press `Alt+T` or use the context menu **Translate selection**.
- A floating window shows the translation plus optional phonetic/definition/example.
- Click **Add to vocab** to save to IndexedDB.
- Open the popup or `chrome://extensions` → the extension → **Extension options** to configure the LLM key, target language, display toggles, and manage vocab (search, pagination, batch delete).
