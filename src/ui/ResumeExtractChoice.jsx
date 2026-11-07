import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { startResumeParse } from "../api/resumeApi";

/**
 * Post-upload step: start AI resume extraction or skip (parse later from Resumes).
 */
export function ResumeExtractChoice({ resume, onSkip, skipLabel = "Skip for now" }) {
  const [extracting, setExtracting] = useState(false);

  if (!resume?.id) {
    return null;
  }

  async function handleExtract() {
    setExtracting(true);
    try {
      const response = await startResumeParse(resume.id);
      toast.success(response.message || "Resume extraction started");
      onSkip?.({ extracted: true });
    } catch (err) {
      toast.error(err.message || "Could not start extraction");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <div className="form-grid">
      <p className="muted" style={{ margin: 0 }}>
        <strong>{resume.file_name}</strong> was uploaded. Extract structured data so HireReach can match
        jobs to your experience, or skip and do it later from the{" "}
        <Link to="/app/resumes">Resumes</Link> page.
      </p>
      <div className="modal-actions resume-upload-modal-actions">
        <button className="ghost-btn" disabled={extracting} onClick={() => onSkip?.({ extracted: false })} type="button">
          {skipLabel}
        </button>
        <button className="primary-btn" disabled={extracting} onClick={handleExtract} type="button">
          {extracting ? "Starting…" : "Extract for job search"}
        </button>
      </div>
    </div>
  );
}
