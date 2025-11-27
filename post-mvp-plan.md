## 2. Post-MVP Optimization Phases

### Phase A – Supabase sync & account

**Goal:** Move from local-only to cloud-sync’d vocab across devices.

**Scope:**

* Supabase auth (email / magic link / OAuth, your choice).
* `vocab_items` table with your full schema (including `sync_status`, `is_deleted`).
* One-way & two-way sync.

**Key tasks:**

* [ ] Setup Supabase project & `vocab_items` schema + RLS.
* [ ] Add `@supabase/supabase-js`, initialize client with user token.
* [ ] Options → “同步设置” tab:

  * [ ] Login UI, show current user.
  * [ ] “自动同步” toggle.
  * [ ] “立即同步” button.
* [ ] Background sync engine:

  * [ ] `syncLocalToSupabase`: push local items with `local_only/pending/sync_error`.
  * [ ] `syncSupabaseToLocal`: pull remote changes and merge with conflict policy (“last updated wins”).
* [ ] Mark items with `sync_status` and show a small icon in vocab list for errors.
* [ ] On login, run initial sync; on new vocab, mark as `pending` and push in background.

---

### Phase B – AnkiConnect integration

**Goal:** “One-click” export of vocab to Anki, with customizable Note Type/Deck.

**Scope:**

* AnkiConnect client (local HTTP).
* Note field mapping from `VocabItem` to Anki fields.
* Import flow with result summary.

**Key tasks:**

* [ ] Implement Anki client (`callAnki`).
* [ ] Options → “生词本设置” / “Anki” area:

  * [ ] Deck name input.
  * [ ] Note Type input.
  * [ ] Mapping UI: internal fields → Anki fields.
  * [ ] “测试连接” button.
* [ ] `buildAnkiNoteFromVocabItem` helper.
* [ ] Export flow:

  * [ ] In vocab tab, add “导入所有到 Anki” (or by filter/selection).
  * [ ] For each item:

    * Build note.
    * Call `addNote`.
    * On success, set `anki_note_id`.
  * [ ] Show summary: success count, failure count, error messages.
* [ ] Decide duplicate strategy and store unique identifier in `Meta` field.

---

### Phase C – Advanced settings & multi-LLM

**Goal:** Make it configurable and robust for power users.

**Scope:**

* Multiple LLM providers with priority & failover.
* Custom translation prompt.
* Context configuration (before/after sentences).
* More display settings.

**Key tasks:**

* [ ] Extend `LLMSettings` to support multiple providers:

  * Name, base URL, model, API key, enabled, priority.
* [ ] Options → “LLM 配置”:

  * UI to add/remove providers, set priority, toggle enabled.
* [ ] Implement failover:

  * `callLLMWithFailover(prompt)` loops over providers by priority, tries until success.
* [ ] “翻译与显示设置” tab:

  * Custom prompt template field (with vars like `{{TEXT}}`, `{{TARGET_LANG}}`).
  * Context window setting: “前后 N 句”.
* [ ] Use settings in `buildTranslationPrompt` and in content script (for context).

---

### Phase D – UX polish, floating window, and shortcuts

**Goal:** Make daily use pleasant and smooth.

**Scope:**

* Floating window: drag, theme, subtle animations.
* Better loading skeleton.
* Clearer error states.

**Key tasks:**

* [ ] Add drag functionality to floating window header.
* [ ] Theme:

  * Light/dark mode toggle in settings.
  * Apply theme to floating window & options.
* [ ] CSS polish:

  * Rounded corners, box shadow, nice typography.
  * Short fade-in/fade-out animations.
* [ ] Improve loading:

  * Skeleton UI for word/sections instead of just “loading text”.
* [ ] Error UX:

  * Distinct messages for:

    * LLM error (with auto retry ×2).
    * Rate limit/quota.
    * Network offline.
    * Supabase sync error.
    * Anki not running.

---

### Phase E – i18n & multi-language UI

**Goal:** Full bilingual UI (中文 / English), matching spec.

**Scope:**

* All UI strings translatable.
* Language switcher (persistent).
* Floating window localized too.

**Key tasks:**

* [ ] Introduce i18n library or simple dictionary-based solution.
* [ ] Create `en` / `zh` translation files.
* [ ] Wrap React components with i18n provider.
* [ ] Add “语言设置” tab:

  * Language dropdown.
  * Persist selection in settings.
* [ ] Update floating window to use same translations for labels/buttons.
* [ ] Ensure error messages and tooltips localized.

---

### Phase F – Hardening & release polish

**Goal:** Get ready for public users.

**Scope:**

* Stability, privacy, and performance.
* Better documentation and demos.

**Key tasks:**

* [ ] Add robust logging (only locally, no PII).
* [ ] Performance tuning:

  * Minimize bundle size, lazy-load options/popup.
  * Ensure content script is lightweight.
* [ ] Security & privacy review:

  * Confirm API key storage rules.
  * Document data handling (no auto storing of selected text).
* [ ] Tests:

  * Unit tests for JSON parsing.
  * A few end-to-end checks (manual or automated) for core flows.
* [ ] Update README + create simple landing page / docs with GIFs.
