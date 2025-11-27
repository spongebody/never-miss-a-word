import { buildTranslationPrompt, safeParseLLMJson } from "./prompt";
import { Settings, TranslationResult, TranslationType, WordResult } from "./types";

export async function callLLMTranslate(
  text: string,
  type: TranslationType,
  settings: Settings,
  customPrompt?: string,
  contextText?: string,
): Promise<TranslationResult> {
  if (!settings.apiKey) {
    throw new Error("Missing API key. Please set it in Settings.");
  }

  const prompt = buildTranslationPrompt(text, type, settings.targetLang, customPrompt, contextText);
  const url = `${settings.baseUrl.replace(/\/$/, "")}/chat/completions`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const textBody = await response.text();
    throw new Error(`LLM request failed: ${response.status} ${textBody}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Empty LLM response");
  }

  const parsed = safeParseLLMJson(content);
  if (!parsed?.type) {
    throw new Error("Unexpected LLM response format");
  }

  return normalizeResult(parsed, text);
}

function normalizeResult(result: any, fallbackSource: string): TranslationResult {
  if (result.type === "word") {
    const normalized: WordResult = {
      type: "word",
      word: result.word ?? fallbackSource,
      translation: result.translation ?? "",
      definition_en: result.definition_en,
      context_sentence: result.context_sentence,
      context_sentence_translation: result.context_sentence_translation,
      phonetic: result.phonetic,
      similar_words: result.similar_words,
    };
    return normalized;
  }

  const normalized: TranslationResult = {
    type: "sentence",
    sentence: result.sentence ?? fallbackSource,
    sentence_translation_literal: result.sentence_translation_literal,
    sentence_translation_natural: result.sentence_translation_natural,
    keywords: result.keywords,
    context: result.context,
  };
  return normalized;
}
