import { useState } from "react";
import { toast } from "react-toastify";
import { createUserAiConfig } from "../api/userAiConfigApi";
import {
  AI_PROVIDER,
  AI_PROVIDER_OPTIONS,
  DEFAULT_AI_KEY_NAME,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_OPENAI_MODEL,
  modelsForProvider,
} from "../constants/aiModels";

export function AiKeyConfigForm({
  onSaved,
  submitLabel = "Add API key (set active)",
  layout = "page",
  showIntroNote = true,
}) {
  const [saving, setSaving] = useState(false);
  const [provider, setProvider] = useState(AI_PROVIDER.GEMINI);
  const [model, setModel] = useState(DEFAULT_GEMINI_MODEL);
  const [keyName, setKeyName] = useState(DEFAULT_AI_KEY_NAME);
  const [apiKey, setApiKey] = useState("");

  function onProviderChange(nextProvider) {
    setProvider(nextProvider);
    const allowed = modelsForProvider(nextProvider);
    if (!allowed.includes(model)) {
      setModel(
        nextProvider === AI_PROVIDER.GEMINI ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENAI_MODEL,
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = keyName.trim();
    const trimmedKey = apiKey.trim();
    if (!trimmedName) {
      toast.error("Key name is required.");
      return;
    }
    if (!trimmedKey) {
      toast.error("API key is required.");
      return;
    }
    setSaving(true);
    try {
      await createUserAiConfig({
        ai_provider: provider,
        key_name: trimmedName,
        api_model: model,
        api_key: trimmedKey,
      });
      toast.success("API key added and set as active");
      setKeyName(DEFAULT_AI_KEY_NAME);
      setApiKey("");
      onSaved?.();
    } catch (err) {
      toast.error(err.message || "Could not save API key");
    } finally {
      setSaving(false);
    }
  }

  const formClass =
    layout === "modal" ? "form-grid ai-key-config-form ai-key-config-form-modal" : "form-grid ai-key-config-form";

  return (
    <form className={formClass} onSubmit={handleSubmit}>
      {showIntroNote ? (
        <p className="ai-key-config-form-note muted">
          New keys are <strong>active by default</strong>. Other keys stay saved but inactive until you
          activate them from the list.
        </p>
      ) : null}
      <label>
        Key name
        <span className="ai-key-config-key-hint">A short label so you can tell keys apart</span>
        <input
          className="input"
          maxLength={80}
          onChange={(e) => setKeyName(e.target.value)}
          placeholder="e.g. Work OpenAI, Personal Gemini"
          required
          type="text"
          value={keyName}
        />
      </label>
      <label>
        AI provider
        <select
          className="input"
          onChange={(e) => onProviderChange(Number(e.target.value))}
          value={provider}
        >
          {AI_PROVIDER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Model
        <select className="input" onChange={(e) => setModel(e.target.value)} value={model}>
          {modelsForProvider(provider).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {Number(provider) === AI_PROVIDER.GEMINI ? (
        <div className="ai-key-gemini-help" role="note">
          <p className="ai-key-config-form-note">
            <strong>How to get a free Gemini API key</strong>
          </p>
          <ol className="ai-key-gemini-help-steps">
            <li>
              Open{" "}
              <a href="https://aistudio.google.com/api-keys" rel="noopener noreferrer" target="_blank">
                Google AI Studio → API keys
              </a>
              .
            </li>
            <li>Sign in with your Google account.</li>
            <li>
              Click <strong>Create API key</strong> (you can use the free tier).
            </li>
            <li>Copy the key and paste it in the field below.</li>
          </ol>
        </div>
      ) : null}
      <label>
        API key
        <input
          className="input"
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={
            Number(provider) === AI_PROVIDER.GEMINI
              ? "Paste your Gemini API key"
              : "Paste your provider API key"
          }
          required
          type="password"
          value={apiKey}
        />
      </label>
      <button
        className={`primary-btn ai-key-config-submit${layout === "modal" ? " ai-key-config-submit-modal" : ""}`}
        disabled={saving || !apiKey.trim() || !keyName.trim()}
        type="submit"
      >
        {saving ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
