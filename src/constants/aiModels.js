/** Matches backend `RESUME_PARSE_AI_PROVIDER` (OpenAI=1, Gemini=2). */
export const AI_PROVIDER = {
  OPENAI: 1,
  GEMINI: 2,
};

export const AI_PROVIDER_OPTIONS = [
  { value: AI_PROVIDER.GEMINI, label: "Google Gemini" },
  { value: AI_PROVIDER.OPENAI, label: "OpenAI" },
];

export const OPENAI_MODELS = [
  "gpt-4o",
  "gpt-4o-mini",
  "gpt-4.1",
  "gpt-4.1-mini",
  "gpt-4.1-nano",
  "o3-mini",
];

/** API model ids (kebab-case) — sent as `api_model` to the backend. */
export const GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.8-live",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
];

export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_AI_KEY_NAME = "My Api Key";

export const AI_KEY_ERROR_CODES = {
  NOT_CONFIGURED: "AI_KEY_NOT_CONFIGURED",
  INVALID: "AI_KEY_INVALID",
};

export function modelsForProvider(provider) {
  if (Number(provider) === AI_PROVIDER.GEMINI) {
    return GEMINI_MODELS;
  }
  return OPENAI_MODELS;
}

/** Keeps the user's current model visible when editing a legacy selection. */
export function modelsForProviderIncluding(provider, currentModel) {
  const list = [...modelsForProvider(provider)];
  const current = typeof currentModel === "string" ? currentModel.trim() : "";
  if (current && !list.includes(current)) {
    list.unshift(current);
  }
  return list;
}

export function defaultModelForProvider(provider) {
  if (Number(provider) === AI_PROVIDER.GEMINI) {
    return DEFAULT_GEMINI_MODEL;
  }
  return DEFAULT_OPENAI_MODEL;
}

export function providerLabel(provider) {
  const id = Number(provider);
  return AI_PROVIDER_OPTIONS.find((o) => o.value === id)?.label || "Unknown";
}
