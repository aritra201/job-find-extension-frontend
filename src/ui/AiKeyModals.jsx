import { Link } from "react-router-dom";
import { AiKeyConfigForm } from "./AiKeyConfigForm";
import { ModalLayer } from "./ModalLayer";

/** Add-key dialog on the API Key Config page (same pattern as resume modals). */
export function AiKeyAddModal({ onClose, onSaved }) {
  return (
    <ModalLayer backdropClassName="modal-backdrop ai-key-modal-backdrop">
      <div
        aria-labelledby="ai-key-add-title"
        aria-modal="true"
        className="modal-card-solid ai-key-setup-modal-card ai-key-modal-shell"
        role="dialog"
      >
        <header className="ai-key-modal-header">
          <div className="resume-upload-modal-header">
            <h3 id="ai-key-add-title">Add API key</h3>
            <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
              ×
            </button>
          </div>
          <p className="ai-key-setup-modal-copy">
            Choose OpenAI or Gemini, pick a model, and paste your key. The new key becomes{" "}
            <strong>active</strong> automatically.
          </p>
        </header>
        <div className="ai-key-modal-scroll">
          <AiKeyConfigForm
            layout="modal"
            onSaved={() => {
              onSaved?.();
              onClose?.();
            }}
            showIntroNote={false}
            submitLabel="Add API key"
          />
        </div>
      </div>
    </ModalLayer>
  );
}

export function AiKeySetupModal({ onClose, onSaved, title = "Set your AI provider" }) {
  return (
    <ModalLayer backdropClassName="modal-backdrop ai-key-modal-backdrop">
      <div
        aria-labelledby="ai-key-setup-title"
        aria-modal="true"
        className="modal-card-solid ai-key-setup-modal-card ai-key-modal-shell"
        role="dialog"
      >
        <header className="ai-key-modal-header">
          <div className="resume-upload-modal-header">
            <h3 id="ai-key-setup-title">{title}</h3>
            <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
              ×
            </button>
          </div>
          <p className="ai-key-setup-modal-copy">
            Resume extraction and other AI features use your own API key. Choose a provider, model, and paste
            your key below.
          </p>
        </header>
        <div className="ai-key-modal-scroll">
          <AiKeyConfigForm
            layout="modal"
            onSaved={() => {
              onSaved?.();
              onClose?.();
            }}
            submitLabel="Add key & continue"
          />
          <p className="ai-key-setup-modal-footnote">
            <Link onClick={onClose} to="/app/api-keys">
              Open full API Key Config page
            </Link>
          </p>
        </div>
      </div>
    </ModalLayer>
  );
}

export function AiKeyInvalidModal({ message, onClose, onEditKeys }) {
  return (
    <ModalLayer backdropClassName="modal-backdrop ai-key-modal-backdrop">
      <div
        aria-labelledby="ai-key-invalid-title"
        aria-modal="true"
        className="modal-card-solid ai-key-invalid-modal-card"
        role="dialog"
      >
        <h3 id="ai-key-invalid-title">API key problem</h3>
        <p className="ai-key-setup-modal-copy">
          {message ||
            "Your AI provider rejected the API key. Update it under API Key Config and try resume extract again."}
        </p>
        <div className="modal-actions ai-key-modal-actions">
          <button className="ghost-btn" onClick={onClose} type="button">
            Close
          </button>
          <button className="primary-btn" onClick={onEditKeys} type="button">
            Edit API keys
          </button>
        </div>
      </div>
    </ModalLayer>
  );
}
