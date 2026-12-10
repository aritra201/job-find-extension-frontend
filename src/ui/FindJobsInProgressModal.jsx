import { useNavigate } from "react-router-dom";
import { scrollAppToTop } from "../utils/scrollAppToTop";
import { ModalLayer } from "./ModalLayer";

export function FindJobsInProgressModal({ open, runId, onClose }) {
  const navigate = useNavigate();
  if (!open) return null;

  function goToJobsPage() {
    onClose?.();
    scrollAppToTop();
    navigate("/app/jobs");
  }

  const runLabel =
    runId != null && runId !== "?" && String(runId).trim() !== ""
      ? ` (run #${runId})`
      : "";

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div
        aria-labelledby="find-jobs-progress-title"
        aria-modal="true"
        className="modal-card resume-upload-modal-card find-jobs-progress-modal"
        role="dialog"
      >
        <div className="resume-upload-modal-header">
          <h3 id="find-jobs-progress-title">Job search in progress</h3>
          <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
            ×
          </button>
        </div>
        <p className="muted find-jobs-progress-modal-copy">
          Your job finding is in progress. We&apos;re scraping and saving matches in the background.
          Open the{" "}
          <button className="link-btn" onClick={goToJobsPage} type="button">
            Saved Jobs page
          </button>{" "}
          to view saved listings as they appear. You can run{" "}
          <strong>Structure job desc</strong> there when you&apos;re ready.
        </p>
        <div className="modal-actions resume-upload-modal-actions">
          <button className="ghost-btn" onClick={onClose} type="button">
            Stay on Find Jobs
          </button>
          <button className="primary-btn" onClick={goToJobsPage} type="button">
            Go to Saved Jobs
          </button>
        </div>
      </div>
    </ModalLayer>
  );
}