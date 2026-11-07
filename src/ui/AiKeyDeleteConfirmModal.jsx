import { ModalLayer } from "./ModalLayer";
import { providerLabel } from "../constants/aiModels";

export function AiKeyDeleteConfirmModal({ row, deleting, onCancel, onConfirm }) {
  if (!row) return null;

  return (
    <ModalLayer backdropClassName="modal-backdrop ai-key-modal-backdrop">
      <div
        aria-labelledby="ai-key-delete-title"
        aria-modal="true"
        className="modal-card-solid ai-key-invalid-modal-card"
        role="dialog"
      >
        <h3 id="ai-key-delete-title">Delete API key?</h3>
        <p className="ai-key-setup-modal-copy">
          Remove <strong>{row.key_name || providerLabel(row.ai_provider)}</strong> (
          {providerLabel(row.ai_provider)}, {row.api_model})?
          {row.is_active ? (
            <>
              {" "}
              It is your <strong>active</strong> key — another saved key will become active if one
              exists.
            </>
          ) : (
            " This cannot be undone."
          )}
        </p>
        <div className="modal-actions ai-key-modal-actions">
          <button className="ghost-btn" disabled={deleting} onClick={onCancel} type="button">
            Cancel
          </button>
          <button className="danger-btn" disabled={deleting} onClick={onConfirm} type="button">
            {deleting ? "Deleting…" : "Delete key"}
          </button>
        </div>
      </div>
    </ModalLayer>
  );
}
