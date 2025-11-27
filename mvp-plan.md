## 1. MVP Phase – “Local-first translation + vocab”

### 1.1 MVP Goals

* Translate selected text via **one LLM provider** (e.g. OpenAI).
* Show a **floating translation window** on any web page.
* Allow user to **add translated items to a local vocab list** (IndexedDB).
* Provide a **simple vocab management page** (search + delete).
* Minimal settings: LLM API key, target language.

No Supabase, no Anki, no multi-LLM, no i18n in MVP.

---

### 1.2 MVP Feature Scope

**Included:**

* Selection → translate via shortcut / context menu.
* Floating window UI with:

  * Original text.
  * Translation.
  * Basic extra info (word/sentence fields based on the JSON spec).
  * Buttons: “Add to vocab”, “Copy translation”.
* Local storage of vocab items with your schema (minus sync fields that don’t matter yet).
* Vocab page (options page) with:

  * List view.
  * Search.
  * Basic tags.
  * Pagination.
  * Batch delete.
* Settings page with:

  * LLM config (one provider).
  * Target language.
  * Simple toggles for “show phonetic / example / EN definition”.

**Excluded for MVP:**

* Supabase login & sync.
* Anki integration.
* Multi-provider failover.
* Custom Note Type mapping.
* Full multi-language UI.
* Fancy floating-window animations, drag, themes (can be basic at first).

---

### 1.3 MVP Implementation Plan (step-by-step)

#### Step 0 – Project & tooling

* [ ] Create repo, `package.json`, install:

  * `vite`, `@crxjs/vite-plugin`, `typescript`, `react`, `react-dom`.
* [ ] Configure `tsconfig`, ESLint, Prettier.
* [ ] Add basic `README` with dev instructions.

#### Step 1 – Manifest & chrome extension skeleton (MV3)

* [ ] Create `src/manifest.ts` (or `manifest.json`) with:

  * `manifest_version: 3`.
  * `background.service_worker` entry.
  * `content_scripts` on `<all_urls>`.
  * `action` popup.
  * `options_page`.
  * Permissions: `activeTab`, `scripting`, `contextMenus`, `storage`, `clipboardWrite`, `notifications`.
  * One command, e.g. `translate_selection`.
* [ ] Wire CRX plugin in `vite.config.ts` to output MV3 bundle.

#### Step 2 – UI shells: popup & options

* [ ] Create `src/popup/index.html` + `main.tsx` with a simple React “home” (“Open settings / Open vocab” buttons).
* [ ] Create `src/options/index.html` + `main.tsx`, with:

  * Simple tab layout: `LLM 设置`, `翻译与显示`, `生词本`.
  * For now just placeholder text.

#### Step 3 – Selection detection & messaging

* [ ] In `background/index.ts`:

  * [ ] On install, create context menu: “Translate selection”.
  * [ ] Listen to `chrome.contextMenus.onClicked` and send message to active tab to request translation.
  * [ ] Listen to `chrome.commands.onCommand` (hotkey) and do the same.
* [ ] In `content-scripts/index.ts`:

  * [ ] Track `lastSelection` via `mouseup` + `window.getSelection()`.
  * [ ] On `REQUEST_TRANSLATION` message, send `LLM_TRANSLATE` message to background with selected text.

#### Step 4 – Basic floating window (mock data)

* [ ] Implement a small UI module for the floating window:

  * [ ] Create a container `<div>` injected into the page, with shadow DOM and simple CSS.
  * [ ] Layout: top (original), middle (translation), bottom buttons.
  * [ ] Position near selection (using `getBoundingClientRect()`).
* [ ] Add “loading” state (e.g. “Translating…”).
* [ ] Add “Copy” and “Add to vocab” buttons (hooks only, no real behavior yet).
* [ ] Add click-outside-to-close behavior.
* [ ] Initially, use mock translation data from background to drive UI.

#### Step 5 – LLM integration (single provider)

* [ ] In `libs/llm.ts`:

  * [ ] Define `callLLM(prompt, config)` to hit one provider (e.g. OpenAI Chat Completions).
* [ ] In `libs/settings.ts`:

  * [ ] Define `getSettings` / `saveSettings` with:

    * `llmProvider` (name, baseURL, model).
    * `apiKey`.
    * `targetLang`.
* [ ] In options → “LLM 设置”:

  * [ ] Inputs for API key, model, target language; save to `chrome.storage.sync`.
* [ ] Define prompt builder:

  * [ ] `buildTranslationPrompt(text, type?, targetLang, customPrompt?)` using your JSON spec for word/sentence.
* [ ] In background:

  * [ ] On `LLM_TRANSLATE`:

    * Read settings.
    * Call `callLLM` with built prompt.
    * Parse response as JSON (robust `safeParseLLMJson`).
    * Normalize to either `WordResult` or `SentenceResult`.
    * Return to content script.

#### Step 6 – Wire floating window to real LLM result

* [ ] In content script:

  * [ ] On translation request:

    * Show floating window with loading state.
  * [ ] On success:

    * Update UI with:

      * Original text.
      * Translation.
      * Phonetic / example / EN definition if present.
  * [ ] On error:

    * Show “翻译失败，请稍后重试”.

#### Step 7 – Local vocab database & “Add to vocab”

* [ ] Add IndexedDB via Dexie (or similar):

  * [ ] Define `VocabItem` type (include sync fields but just use `sync_status: "local_only"` for now).
  * [ ] Define `vocab_items` table with indexes on `type`, `tags`, maybe `created_at`.
* [ ] Implement DB functions:

  * [ ] `addVocabItemLocal(item: VocabItem)`.
  * [ ] `queryVocabItems({ search, tags, page, pageSize })`.
  * [ ] `updateVocabItems(ids, patch)`.
  * [ ] `softDeleteVocabItems(ids)`.
* [ ] In background:

  * [ ] Handle message `ADD_VOCAB_ITEM`:

    * Map `WordResult`/`SentenceResult` → `VocabItem`.
    * Save to IndexedDB.
* [ ] In content script:

  * [ ] When user clicks “Add to vocab”:

    * Send `ADD_VOCAB_ITEM`.
    * On success, show “已加入生词本”.

#### Step 8 – Vocab management page (MVP)

* [ ] In options “生词本” tab:

  * [ ] On mount, request vocab list from background (`LIST_VOCAB_ITEMS`).
  * [ ] Render simple list/cards:

    * Original (word/sentence).
    * Translation.
    * Tags.
    * Created time (optional).
  * [ ] Add search box:

    * Debounced input that re-queries `LIST_VOCAB_ITEMS` with search text.
  * [ ] Add simple pagination controls (page #, prev/next).
  * [ ] Add checkboxes to select items + “删除选中” button:

    * Send `BULK_DELETE_VOCAB` to background → `softDelete`.
* [ ] Optional: add simple tag display (term-level, no full tag management yet if you want to keep MVP lean).

#### Step 9 – Minimal display settings

* [ ] In “翻译与显示” tab:

  * [ ] Toggles:

    * Show phonetic.
    * Show example sentence.
    * Show EN definition.
  * [ ] Save to settings.
* [ ] In floating window:

  * [ ] Conditionally render those sections based on toggles.

Once these are done, you have an MVP that:

* Translates via LLM.
* Shows a usable floating window.
* Saves vocab locally.
* Lets you browse and clean up your vocab list.

Ship to early users / yourself.
