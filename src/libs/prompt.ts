import { TranslationType } from "./types";

export function buildTranslationPrompt(
  text: string,
  type: TranslationType,
  targetLang: string,
  customPrompt?: string,
  contextText?: string,
) {
  const baseInstruction =
    customPrompt ??
    "You are a translation assistant. Return pure JSON with no commentary.";

  const wordSchema = `{
  "type": "word",
  "word": "original word",
  "translation": "translated word in ${targetLang}",
  "definition_en": "short English definition",
  "context_sentence": "example sentence",
  "context_sentence_translation": "translation of example",
  "phonetic": "/phonetic/",
  "similar_words": ["a","b","c"]
}`;

  const sentenceSchema = `{
  "type": "sentence",
  "sentence": "original sentence",
  "sentence_translation_literal": "literal translation in ${targetLang}",
  "sentence_translation_natural": "natural translation in ${targetLang}",
  "keywords": [
    {
      "word": "keyword in original language (impactful/uncommon)",
      "translation": "translation in ${targetLang}"
    }
  ],
  "context": "extra context if needed"
}`;

  const schema = type === "word" ? wordSchema : sentenceSchema;

  const contextPart = contextText
    ? `\nSelection context (keep this as context_sentence): """${contextText.trim()}"""`
    : "";

  return `${baseInstruction}
Translate the following ${type} to ${targetLang}. If context is provided, use it to disambiguate meaning and set it as context_sentence/context_sentence_translation. For sentences, return keywords as objects with the original word and its translation, focusing on impactful or uncommon words.
Output JSON exactly matching this shape:
${schema}

Text: """${text}"""${contextPart}`;
}

export function safeParseLLMJson(raw: string): any | null {
  try {
    return JSON.parse(raw);
  } catch (err) {
    const first = raw.indexOf("{");
    const last = raw.lastIndexOf("}");
    if (first !== -1 && last !== -1 && last > first) {
      try {
        return JSON.parse(raw.slice(first, last + 1));
      } catch (err2) {
        console.error("Failed to parse trimmed JSON", err2);
      }
    }
    console.error("Failed to parse LLM JSON", err);
    return null;
  }
}
