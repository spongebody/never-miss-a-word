import {
  addVocabItemLocal,
  queryVocabItems,
  softDeleteVocabItems,
  updateVocabItems,
  listAllTags,
  createTag,
  deleteTag,
  renameTag,
  exportAllVocab,
} from "../libs/db";
import { callLLMTranslate } from "../libs/llm";
import { MessageType } from "../libs/messages";
import { getSettings, saveSettings } from "../libs/settings";
import { TranslationRequest, TranslationResult, TranslationType, VocabItem } from "../libs/types";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "translate-selection",
    title: "Translate selection",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "translate-selection") {
    triggerTranslation(tab?.id);
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "translate_selection") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      triggerTranslation(tab?.id);
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === MessageType.LLM_TRANSLATE) {
    handleLLMTranslate(message as TranslationRequest)
      .then((result) => sendResponse({ success: true, result }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.ADD_VOCAB_ITEM) {
    const vocab = mapResultToVocab(message.sourceText, message.result as TranslationResult);
    addVocabItemLocal(vocab)
      .then((saved) => sendResponse({ success: true, item: saved }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.LIST_VOCAB_ITEMS) {
    queryVocabItems(message.query)
      .then((res) => sendResponse({ success: true, ...res }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.BULK_DELETE_VOCAB) {
    softDeleteVocabItems(message.ids as string[])
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.UPDATE_VOCAB_ITEMS) {
    updateVocabItems(message.ids as string[], message.patch as Partial<VocabItem>)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.LIST_TAGS) {
    listAllTags()
      .then((tags) => sendResponse({ success: true, tags }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.CREATE_TAG) {
    createTag(message.name as string)
      .then((tag) => sendResponse({ success: true, tag }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.DELETE_TAG) {
    deleteTag(message.name as string)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.RENAME_TAG) {
    renameTag(message.oldName as string, message.newName as string)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.EXPORT_VOCAB) {
    exportAllVocab()
      .then((items) => sendResponse({ success: true, items }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.GET_SETTINGS) {
    getSettings()
      .then((settings) => sendResponse({ success: true, settings }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message?.type === MessageType.SAVE_SETTINGS) {
    saveSettings(message.settings)
      .then((settings) => sendResponse({ success: true, settings }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  return undefined;
});

async function handleLLMTranslate(req: TranslationRequest): Promise<TranslationResult> {
  const settings = await getSettings();
  const inferredType = req.translationType ?? inferType(req.text);
  const result = await callLLMTranslate(req.text, inferredType, settings, undefined, req.contextText);
  return result;
}

function triggerTranslation(tabId?: number) {
  if (!tabId) return;
  chrome.tabs.sendMessage(tabId, { type: MessageType.TRIGGER_TRANSLATION }, (resp) => {
    if (chrome.runtime.lastError) {
      const manifest = chrome.runtime.getManifest();
      const files = manifest.content_scripts?.[0]?.js;
      if (files && files.length > 0) {
        chrome.scripting.executeScript(
          {
            target: { tabId },
            files,
          },
          () => {
            chrome.tabs.sendMessage(tabId, { type: MessageType.TRIGGER_TRANSLATION });
          },
        );
      }
    }
    return resp;
  });
}

function inferType(text: string): TranslationType {
  const normalized = text.trim();
  if (!normalized) return "word";
  if (normalized.split(/\s+/).length > 3 || normalized.includes(".")) {
    return "sentence";
  }
  return "word";
}

function mapResultToVocab(sourceText: string, result: TranslationResult): VocabItem {
  if (result.type === "word") {
    return {
      type: "word",
      source_text: sourceText,
      translation: result.translation,
      tags: [],
      meta: { created_at: Date.now() },
      word: result.word,
      definition_en: result.definition_en,
      context_sentence: result.context_sentence,
      context_sentence_translation: result.context_sentence_translation,
      phonetic: result.phonetic,
      similar_words: result.similar_words,
    };
  }
  return {
    type: "sentence",
    source_text: sourceText,
    translation: result.sentence_translation_natural ?? result.sentence_translation_literal ?? "",
    tags: [],
    meta: { created_at: Date.now() },
    sentence: result.sentence,
    sentence_translation_literal: result.sentence_translation_literal,
    sentence_translation_natural: result.sentence_translation_natural,
    keywords: result.keywords,
    context: result.context,
  };
}
