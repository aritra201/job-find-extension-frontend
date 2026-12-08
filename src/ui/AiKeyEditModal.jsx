import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { updateUserAiConfig } from "../api/userAiConfigApi";
import {
  AI_PROVIDER,
  AI_PROVIDER_OPTIONS,
  DEFAULT_AI_KEY_NAME,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_OPENAI_MODEL,
  modelsForProvider,
  modelsForProviderIncluding,
  providerLabel,
} from "../constants/aiModels";
import { ModalLayer } from "./ModalLayer";
import { SecretKeyInput } from "./SecretKeyInput";

export function AiKeyEditModal({ row, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [provider, setProvider] = useState(AI_PROVIDER.GEMINI);
  const [model, setModel] = useState(DEFAULT_GEMINI_MODEL);
  const [keyName, setKeyName] = useState(DEFAULT_AI_KEY_NAME);
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    if (!row) return;
    const p = Number(row.ai_provider);
    setProvider(p);
    setModel(
      row.api_model ||
        (p === AI_PROVIDER.GEMINI ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENAI_MODEL),
    );
    setKeyName(row.key_name?.trim() || DEFAULT_AI_KEY_NAME);
    setApiKey("");
  }, [row]);

  if (!row) return null;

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
    if (!trimmedName) {
      toast.error("Key name is required.");
      return;
    }
    setSaving(true);
    try {
      const body = { ai_provider: provider, api_model: model, key_name: trimmedName };
      const trimmed = apiKey.trim();
      if (trimmed) {
        body.api_key = trimmed;
      }
      await updateUserAiConfig(row.id, body);
      toast.success("API key updated");
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message || "Could not update API key");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalLayer backdropClassName="modal-backdrop ai-key-modal-backdrop">
      <div
        aria-labelledby="ai-key-edit-title"
        aria-modal="true"
        className="modal-card-solid ai-key-setup-modal-card ai-key-modal-shell"
        role="dialog"
      >
        <header className="ai-key-modal-header">
          <div className="resume-upload-modal-header">
            <h3 id="ai-key-edit-title">Edit API key</h3>
            <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
              ×
            </button>
          </div>
          <p className="ai-key-setup-modal-copy">
            Update the label, provider, model, or replace the key for{" "}
            <strong>{row.key_name || providerLabel(row.ai_provider)}</strong>
            {row.is_active ? " (currently active)" : ""}. Leave API key blank to keep the existing value.
          </p>
        </header>
        <div className="ai-key-modal-scroll">
        <form className="form-grid ai-key-config-form ai-key-config-form-modal" onSubmit={handleSubmit}>
          <label>
            Key name
            <input
              className="input"
              maxLength={80}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="e.g. Work OpenAI"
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
              {modelsForProviderIncluding(provider, model).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            New API key (optional)
            <span className="ai-key-config-key-hint">Current masked: {row.api_key_preview || "—"}</span>
            <SecretKeyInput
              onChange={setApiKey}
              placeholder="Paste only if replacing the key"
              value={apiKey}
            />
          </label>
          <div className="modal-actions ai-key-modal-actions">
            <button className="ghost-btn" disabled={saving} onClick={onClose} type="button">
              Cancel
            </button>
            <button className="primary-btn" disabled={saving} type="submit">
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
        </div>
      </div>
    </ModalLayer>
  );
}
