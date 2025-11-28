export type TranslationType = "word" | "sentence";

export interface WordResult {
  type: "word";
  word: string;
  translation: string;
  definition_en?: string;
  context_sentence?: string;
  context_sentence_translation?: string;
  phonetic?: string;
  similar_words?: string[];
}

export interface SentenceResult {
  type: "sentence";
  sentence: string;
  sentence_translation_literal?: string;
  sentence_translation_natural?: string;
  keywords?: Array<{ word: string; translation?: string }>;
  context?: string;
}

export type TranslationResult = WordResult | SentenceResult;

export interface TranslationRequest {
  text: string;
  translationType?: TranslationType;
  contextText?: string;
}

export interface Settings {
  apiKey: string;
  baseUrl: string;
  model: string;
  targetLang: string;
  showPhonetic: boolean;
  showExample: boolean;
  showDefinition: boolean;
  hotkey: string;
}

export interface VocabItem {
  id?: string;
  type: TranslationType;
  source_text: string;
  translation: string;
  tags: string[];
  meta: {
    created_at: number;
  };
  word?: WordResult["word"];
  definition_en?: WordResult["definition_en"];
  context_sentence?: WordResult["context_sentence"];
  context_sentence_translation?: WordResult["context_sentence_translation"];
  phonetic?: WordResult["phonetic"];
  similar_words?: WordResult["similar_words"];
  sentence?: SentenceResult["sentence"];
  sentence_translation_literal?: SentenceResult["sentence_translation_literal"];
  sentence_translation_natural?: SentenceResult["sentence_translation_natural"];
  keywords?: SentenceResult["keywords"];
  context?: SentenceResult["context"];
  sync_status?: "local_only";
  is_deleted?: boolean;
}

export interface VocabQuery {
  search?: string;
  page?: number;
  pageSize?: number;
  tags?: string[];
  type?: TranslationType;
}

export interface TagRecord {
  id?: string;
  name: string;
  created_at?: number;
}
