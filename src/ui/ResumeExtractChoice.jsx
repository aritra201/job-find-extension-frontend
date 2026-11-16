import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AiKeyInvalidModal, AiKeySetupModal } from "./AiKeyModals";
import { useAiGatedResumeParse } from "../hooks/useAiGatedResumeParse";
import { useResumeParseSync } from "../state/ResumeParseSyncContext";

/**
 * Post-upload step: start AI resume extraction or skip (parse later from Resumes).
 */
export function ResumeExtractChoice({ resume, onSkip, skipLabel = "Skip for now", onAiOverlayChange }) {
  const aiGate = useAiGatedResumeParse();
  const { watchResumeParse } = useResumeParseSync();

  useEffect(() => {
    onAiOverlayChange?.(aiGate.setupOpen || aiGate.invalidOpen);
  }, [aiGate.setupOpen, aiGate.invalidOpen, onAiOverlayChange]);

  if (!resume?.id) {
    return null;
  }

  async function handleExtract() {
    const result = await aiGate.requestParse(resume.id);
    if (result) {
      watchResumeParse(resume.id);
      onSkip?.({ extracted: true });
    }
  }

  async function handleKeysSaved() {
    const result = await aiGate.onKeysSaved();
    if (result) {
      watchResumeParse(resume.id);
      onSkip?.({ extracted: true });
    }
  }

  return (
    <>
      <div className="form-grid">
        <p className="muted" style={{ margin: 0 }}>
          <strong>{resume.file_name}</strong> was uploaded. Extract structured data so HireReach can match
          jobs to your experience, or skip and do it later from the{" "}
          <Link to="/app/resumes">Resumes</Link> page.
        </p>
        <div className="modal-actions resume-upload-modal-actions">
          <button
            className="ghost-btn"
            disabled={aiGate.busy}
            onClick={() => onSkip?.({ extracted: false })}
            type="button"
          >
            {skipLabel}
          </button>
          <button className="primary-btn" disabled={aiGate.busy} onClick={handleExtract} type="button">
            {aiGate.busy ? "Starting…" : "Extract for job search"}
          </button>
        </div>
      </div>

      {aiGate.setupOpen ? (
        <AiKeySetupModal onClose={aiGate.closeSetup} onSaved={handleKeysSaved} />
      ) : null}
      {aiGate.invalidOpen ? (
        <AiKeyInvalidModal
          message={aiGate.invalidMessage}
          onClose={aiGate.closeInvalid}
          onEditKeys={aiGate.openEditFromInvalid}
        />
      ) : null}
    </>
  );
}
