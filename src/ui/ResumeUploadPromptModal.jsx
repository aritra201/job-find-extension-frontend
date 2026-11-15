import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { getResumes, uploadResume } from "../api/resumeApi";
import { isResumeUploadPromptDismissed, setResumeUploadPromptDismissed } from "../api/session";
import { ModalLayer } from "./ModalLayer";
import { ResumeExtractChoice } from "./ResumeExtractChoice";

/**
 * Shown when the user has no resumes yet (GET /resumes empty).
 * Closable via the header close control or "Maybe later" (not by clicking the backdrop).
 * Dismissed for the current browser tab until logout (session cleared).
 */
export function ResumeUploadPromptModal({ user }) {
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(true);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadedResume, setUploadedResume] = useState(null);
  const [aiOverlayActive, setAiOverlayActive] = useState(false);

  useEffect(() => {
    if (!user) {
      setOpen(false);
      setChecking(false);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      setChecking(true);
      try {
        const response = await getResumes();
        if (cancelled) return;
        const list = response.data || [];
        const noResumes = Array.isArray(list) && list.length === 0;
        if (noResumes && !isResumeUploadPromptDismissed(user.id)) {
          setOpen(true);
        } else {
          setOpen(false);
        }
      } catch {
        if (!cancelled) setOpen(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function dismiss() {
    if (user?.id != null) {
      setResumeUploadPromptDismissed(user.id);
    }
    setUploadedResume(null);
    setOpen(false);
  }

  function finishAfterUpload() {
    if (user?.id != null) {
      setResumeUploadPromptDismissed(user.id);
    }
    setUploadedResume(null);
    setOpen(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      const message = "Please choose a file to upload.";
      setError(message);
      toast.error(message);
      return;
    }
    setUploading(true);
    setError("");
    try {
      const response = await uploadResume({ file, fileName });
      toast.success(response.message || "Resume uploaded");
      setFile(null);
      setFileName("");
      setUploadedResume(response.data || null);
    } catch (err) {
      const message = err.message || "Upload failed";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  if (!user || checking || !open) {
    return null;
  }

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div
        aria-labelledby="resume-upload-modal-title"
        aria-modal="true"
        className={`modal-card resume-upload-modal-card${aiOverlayActive ? " resume-upload-modal-card--hidden" : ""}`}
        role="dialog"
      >
        <div className="resume-upload-modal-header">
          <h3 id="resume-upload-modal-title">
            {uploadedResume ? "Extract resume data?" : "Add your resume"}
          </h3>
          <button
            aria-label="Close"
            className="resume-upload-modal-close"
            onClick={dismiss}
            type="button"
          >
            ×
          </button>
        </div>

        {uploadedResume ? (
          <ResumeExtractChoice
            onAiOverlayChange={setAiOverlayActive}
            onSkip={finishAfterUpload}
            resume={uploadedResume}
          />
        ) : (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Upload a CV so HireReach can analyze jobs against your experience. Parsing is optional—you
              can extract data after upload or later from{" "}
              <Link onClick={dismiss} to="/app/resumes">
                Resumes
              </Link>
              .
            </p>

            <form className="form-grid" onSubmit={handleSubmit}>
              <label>
                Resume file (.pdf, .doc, .docx)
                <input
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="input"
                  onChange={(event) => {
                    const selectedFile = event.target.files?.[0] || null;
                    setFile(selectedFile);
                    setFileName(selectedFile?.name || "");
                  }}
                  type="file"
                />
              </label>
              <label>
                Display file name (optional)
                <input
                  className="input"
                  onChange={(event) => setFileName(event.target.value)}
                  value={fileName}
                />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <div className="modal-actions resume-upload-modal-actions">
                <button className="ghost-btn" onClick={dismiss} type="button">
                  Maybe later
                </button>
                <button className="primary-btn" disabled={uploading} type="submit">
                  {uploading ? "Uploading…" : "Upload resume"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </ModalLayer>
  );
}
