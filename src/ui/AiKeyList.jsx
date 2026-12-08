import { useState } from "react";
import { toast } from "react-toastify";
import {
  activateUserAiConfig,
  deactivateUserAiConfig,
  deleteUserAiConfig,
  revealUserAiConfigKey,
} from "../api/userAiConfigApi";
import { providerLabel } from "../constants/aiModels";
import { AiKeyDeleteConfirmModal } from "./AiKeyDeleteConfirmModal";
import { AiKeyEditModal } from "./AiKeyEditModal";

function IconEye({ hidden }) {
  if (hidden) {
    return (
      <svg aria-hidden className="ai-key-icon-svg" viewBox="0 0 24 24">
        <path
          d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path d="M1 1l22 22" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg aria-hidden className="ai-key-icon-svg" viewBox="0 0 24 24">
      <path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" fill="none" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg aria-hidden className="ai-key-icon-svg" viewBox="0 0 24 24">
      <rect
        fill="none"
        height="13"
        rx="2"
        ry="2"
        stroke="currentColor"
        strokeWidth="2"
        width="13"
        x="9"
        y="9"
      />
      <path
        d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export function AiKeyList({ items, onChanged }) {
  const [busyId, setBusyId] = useState(null);
  const [revealed, setRevealed] = useState({});
  const [editRow, setEditRow] = useState(null);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function handleActivate(id) {
    setBusyId(id);
    try {
      await activateUserAiConfig(id);
      toast.success("Active API key updated");
      onChanged?.();
    } catch (err) {
      toast.error(err.message || "Could not activate key");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeactivate(id) {
    setBusyId(id);
    try {
      await deactivateUserAiConfig(id);
      toast.success("API key deactivated");
      onChanged?.();
    } catch (err) {
      toast.error(err.message || "Could not deactivate key");
    } finally {
      setBusyId(null);
    }
  }

  function openDeleteModal(row) {
    setDeleteRow(row);
  }

  function closeDeleteModal() {
    if (deleting) return;
    setDeleteRow(null);
  }

  async function handleDeleteConfirmed() {
    if (!deleteRow) return;
    const id = deleteRow.id;
    setDeleting(true);
    setBusyId(id);
    try {
      await deleteUserAiConfig(id);
      toast.success("API key removed");
      setDeleteRow(null);
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      onChanged?.();
    } catch (err) {
      toast.error(err.message || "Could not delete key");
    } finally {
      setDeleting(false);
      setBusyId(null);
    }
  }

  async function handleReveal(id) {
    if (revealed[id]) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    setBusyId(id);
    try {
      const response = await revealUserAiConfigKey(id);
      const key = response.data?.api_key;
      if (!key) throw new Error("Empty key");
      setRevealed((prev) => ({ ...prev, [id]: key }));
    } catch (err) {
      toast.error(err.message || "Could not load key");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopy(id) {
    setBusyId(id);
    try {
      let text = revealed[id];
      if (!text) {
        const response = await revealUserAiConfigKey(id);
        text = response.data?.api_key;
      }
      if (!text) throw new Error("Empty key");
      await navigator.clipboard.writeText(text);
      toast.success("API key copied");
    } catch (err) {
      toast.error(err.message || "Could not copy key");
    } finally {
      setBusyId(null);
    }
  }

  if (!items?.length) {
    return (
      <div className="ai-key-empty-state">
        <p className="muted">No API keys saved yet.</p>
        <p className="ai-key-empty-hint">Click <strong>Add API key</strong> above to get started.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="ai-key-card-list">
        {items.map((row) => (
          <li key={row.id}>
            <article
              className={`ai-key-entry-card${row.is_active ? " ai-key-entry-card--active" : ""}`}
            >
              <div className="ai-key-entry-top">
                <div className="ai-key-entry-title">
                  <h4 className="ai-key-entry-name" title={row.key_name}>
                    {row.key_name || providerLabel(row.ai_provider)}
                  </h4>
                  <div className="ai-key-entry-title-row">
                    <span className="ai-key-entry-provider">{providerLabel(row.ai_provider)}</span>
                    {row.is_active ? (
                      <span className="status-pill status-parsed ai-key-status-pill">Active</span>
                    ) : (
                      <span className="status-pill status-inactive ai-key-status-pill">Inactive</span>
                    )}
                  </div>
                </div>
                <code className="ai-key-entry-model" title={row.api_model}>
                  {row.api_model}
                </code>
              </div>

              <div className="ai-key-entry-key-row">
                <span className="ai-key-entry-key-label">API key</span>
                <div className="ai-key-entry-key-value">
                  {revealed[row.id] ? (
                    <code className="ai-key-revealed ai-key-revealed--inline">{revealed[row.id]}</code>
                  ) : (
                    <span className="ai-key-entry-mask">{row.api_key_preview || "—"}</span>
                  )}
                  <div className="ai-key-entry-key-tools">
                    <button
                      aria-label={revealed[row.id] ? "Hide API key" : "Show API key"}
                      className="ai-key-icon-btn"
                      disabled={busyId === row.id}
                      onClick={() => handleReveal(row.id)}
                      title={revealed[row.id] ? "Hide key" : "Show key"}
                      type="button"
                    >
                      <IconEye hidden={Boolean(revealed[row.id])} />
                    </button>
                    <button
                      aria-label="Copy API key"
                      className="ai-key-icon-btn"
                      disabled={busyId === row.id}
                      onClick={() => handleCopy(row.id)}
                      title="Copy key"
                      type="button"
                    >
                      <IconCopy />
                    </button>
                  </div>
                </div>
              </div>

              <div className="ai-key-entry-actions">
                <button
                  className="ghost-btn ai-key-action-btn"
                  disabled={busyId === row.id}
                  onClick={() => setEditRow(row)}
                  type="button"
                >
                  Edit
                </button>
                {row.is_active ? (
                  <button
                    className="ghost-btn ai-key-action-btn"
                    disabled={busyId === row.id}
                    onClick={() => handleDeactivate(row.id)}
                    type="button"
                  >
                    Deactivate
                  </button>
                ) : (
                  <button
                    className="primary-btn ai-key-action-btn"
                    disabled={busyId === row.id}
                    onClick={() => handleActivate(row.id)}
                    type="button"
                  >
                    Set active
                  </button>
                )}
                <button
                  className="ghost-btn ai-key-action-btn ai-key-action-btn--danger"
                  disabled={busyId === row.id}
                  onClick={() => openDeleteModal(row)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          </li>
        ))}
      </ul>

      {editRow ? (
        <AiKeyEditModal
          onClose={() => setEditRow(null)}
          onSaved={() => {
            setEditRow(null);
            onChanged?.();
          }}
          row={editRow}
        />
      ) : null}

      {deleteRow ? (
        <AiKeyDeleteConfirmModal
          deleting={deleting}
          onCancel={closeDeleteModal}
          onConfirm={handleDeleteConfirmed}
          row={deleteRow}
        />
      ) : null}
    </>
  );
}
