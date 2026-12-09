import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { deleteResume, getResumeById, getResumes, uploadResume } from "../api/resumeApi";
import { useAiGatedResumeParse } from "../hooks/useAiGatedResumeParse";
import { useResumeParseSync } from "../state/ResumeParseSyncContext";
import { AiKeyInvalidModal, AiKeySetupModal } from "../ui/AiKeyModals";
import { ResumeExtractChoice } from "../ui/ResumeExtractChoice";
import { FileInput } from "../ui/FileInput";
import { StatusPill } from "../ui/StatusPill";
import { bytesToSize } from "../utils/format";
import { resumeParseUserMessage } from "../utils/resumeParseUserMessage";

const STATUS_POLL_MS = 2800;

function canExtractResume(resume) {
  return resume.status === "uploaded" || resume.status === "failed";
}

export function ResumesPage() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [file, setFile] = useState(null);
  const [uploadFieldKey, setUploadFieldKey] = useState(0);
  const [error, setError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [postUploadResume, setPostUploadResume] = useState(null);
  const [postUploadAiOverlay, setPostUploadAiOverlay] = useState(false);
  const aiGate = useAiGatedResumeParse();
  const { watchResumeParse } = useResumeParseSync();

  const loadResumes = useCallback(async ({ silent } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    setError("");
    try {
      const response = await getResumes();
      setResumes(response.data || []);
    } catch (err) {
      const message = err.message || "Could not load resumes";
      setError(message);
      if (!silent) {
        toast.error(message);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  useEffect(() => {
    const needsPoll = resumes.some((r) => r.status === "processing");
    if (!needsPoll) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      loadResumes({ silent: true });
    }, STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [resumes, loadResumes]);

  useEffect(() => {
    setSelectedResume((prev) => {
      if (!prev) return prev;
      const row = resumes.find((r) => r.id === prev.id);
      if (!row) return prev;
      return { ...prev, ...row };
    });
  }, [resumes]);

  const hasResume = !loading && resumes.length > 0;
  const uploadSubmitLabel = uploading
    ? hasResume
      ? "Replacing…"
      : "Uploading…"
    : hasResume
      ? "Replace"
      : "Upload";

  async function handleUpload(event) {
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
      const response = await uploadResume({ file });
      toast.success(
        response.message || (hasResume ? "Resume replaced" : "Resume uploaded"),
      );
      setFile(null);
      setUploadFieldKey((key) => key + 1);
      setPostUploadResume(response.data || null);
      await loadResumes();
    } catch (err) {
      const message = err.message || "Upload failed";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  async function handleExtract(resume) {
    setError("");
    const result = await aiGate.requestParse(resume.id);
    if (result) {
      watchResumeParse(resume.id);
      await loadResumes();
    }
  }

  async function handleInspect(id) {
    setError("");
    try {
      const response = await getResumeById(id);
      setSelectedResume(response.data);
      toast.success("Resume details loaded");
    } catch (err) {
      const message = err.message || "Resume detail fetch failed";
      setError(message);
      toast.error(message);
    }
  }

  function openDeleteModal(resume) {
    setConfirmTarget(resume);
  }

  function closeDeleteModal() {
    if (deleting) return;
    setConfirmTarget(null);
  }

  async function handleDeleteConfirmed() {
    if (!confirmTarget) return;
    const id = confirmTarget.id;
    setDeleting(true);
    setError("");
    try {
      await deleteResume(id);
      toast.success("Resume deleted");
      if (selectedResume?.id === id) {
        setSelectedResume(null);
      }
      setConfirmTarget(null);
      await loadResumes();
    } catch (err) {
      const message = err.message || "Delete failed";
      setError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="section-stack resumes-page">
      <header className="section-head">
        <h2>Resumes</h2>
        <p>
          You can store one resume at a time. Upload a new file to replace the current one. Extraction for
          job search is manual—use Extract after upload or below.
        </p>
      </header>

      <article className="card resumes-list-card">
        <form className="resumes-upload-panel" onSubmit={handleUpload}>
          <header className="resumes-upload-panel-head">
            <h3 className="resumes-upload-title">
              {hasResume ? "Replace resume" : "Add a resume"}
            </h3>
            <p className="field-help-text">
              {hasResume
                ? "Choosing a new file and submitting will remove the previous file from storage."
                : "PDF, DOC, or DOCX"}
            </p>
          </header>
          <div className="resumes-upload-row">
            <label className="resumes-upload-file-label">
              <span className="visually-hidden">Resume file</span>
              <FileInput
                key={uploadFieldKey}
                chooseLabel="Browse"
                onFileChange={(selectedFile) => setFile(selectedFile)}
                required
              />
            </label>
            <button
              className="primary-btn resumes-upload-submit"
              disabled={uploading}
              type="submit"
            >
              {uploadSubmitLabel}
            </button>
          </div>
          {error ? <p className="error-text resumes-upload-error">{error}</p> : null}
        </form>

        <div aria-hidden="true" className="resumes-upload-divider" />

        <h3 className="resumes-list-title">Your resume</h3>
        {loading ? <p>Loading resume…</p> : null}
        {!loading && resumes.length === 0 ? <p>No resume uploaded yet.</p> : null}
        {!loading && resumes.length > 0 ? (
          <div className="table-wrap resumes-table-wrap">
            <table className="table resumes-table">
              <thead>
                <tr>
                  {/* <th>ID</th> */}
                  <th>Name</th>
                  <th>Status</th>
                  <th>Size</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resumes.map((resume) => (
                  <tr key={resume.id}>
                    {/* <td data-label="ID">{resume.id}</td> */}
                    <td className="resumes-col-name" data-label="Name">
                      {resume.file_name}
                    </td>
                    <td data-label="Status">
                      <StatusPill value={resume.status} />
                    </td>
                    <td data-label="Size">{bytesToSize(resume.file_size)}</td>
                    <td className="inline-actions resumes-col-actions" data-label="Actions">
                      <span className="resumes-action-btns">
                        {canExtractResume(resume) ? (
                          <button
                            className="primary-btn resumes-extract-btn"
                            disabled={aiGate.busy}
                            onClick={() => handleExtract(resume)}
                            type="button"
                          >
                            {aiGate.busy
                              ? "Starting…"
                              : resume.status === "failed"
                                ? "Retry extract"
                                : "Extract data"}
                          </button>
                        ) : null}
                        <button
                          className="text-btn"
                          onClick={() => handleInspect(resume.id)}
                          type="button"
                        >
                          View
                        </button>
                        <button
                          className="text-btn text-btn-danger"
                          onClick={() => openDeleteModal(resume)}
                          type="button"
                        >
                          Delete
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </article>

      {selectedResume ? (
        <article className="card resumes-detail-card">
          <h3>Resume detail</h3>
          <p>
            <strong>Type:</strong> {selectedResume.file_type || "Unknown"}
          </p>
          <div className="resumes-detail-file-row">
            <strong>File</strong>
            {selectedResume.file_url ? (
              <a
                className="posting-link-btn resumes-open-file-btn"
                href={selectedResume.file_url}
                rel="noreferrer"
                target="_blank"
              >
                Open file
              </a>
            ) : (
              <span className="muted">Not available</span>
            )}
          </div>
          {selectedResume.status === "failed" && selectedResume.error_message ? (
            <p className="error-text">
              <strong>What went wrong:</strong>{" "}
              {resumeParseUserMessage(selectedResume.error_message)}
            </p>
          ) : null}
          <details>
            <summary>Parsed data JSON</summary>
            <pre className="code-block">{JSON.stringify(selectedResume.parsed_data, null, 2)}</pre>
          </details>
        </article>
      ) : null}

      {postUploadResume ? (
        <div className="modal-backdrop resume-upload-modal-backdrop" role="presentation">
          <div
            aria-modal="true"
            className={`modal-card resume-upload-modal-card${postUploadAiOverlay ? " resume-upload-modal-card--hidden" : ""}`}
            role="dialog"
          >
            <h3>Extract resume data?</h3>
            <ResumeExtractChoice
              onAiOverlayChange={setPostUploadAiOverlay}
              onSkip={({ extracted } = {}) => {
                setPostUploadResume(null);
                setPostUploadAiOverlay(false);
                if (extracted) {
                  loadResumes({ silent: true });
                }
              }}
              resume={postUploadResume}
            />
          </div>
        </div>
      ) : null}

      {aiGate.setupOpen ? (
        <AiKeySetupModal
          onClose={aiGate.closeSetup}
          onSaved={async () => {
            const result = await aiGate.onKeysSaved();
            if (result) await loadResumes({ silent: true });
          }}
        />
      ) : null}

      {aiGate.invalidOpen ? (
        <AiKeyInvalidModal
          message={aiGate.invalidMessage}
          onClose={aiGate.closeInvalid}
          onEditKeys={aiGate.openEditFromInvalid}
        />
      ) : null}

      {confirmTarget ? (
        <div className="modal-backdrop resume-delete-modal-backdrop" role="presentation">
          <div
            aria-labelledby="resume-delete-modal-title"
            aria-modal="true"
            className="modal-card resume-delete-modal-card"
            role="dialog"
          >
            <h3 id="resume-delete-modal-title">Confirm Resume Delete</h3>
            <p className="resume-delete-modal-copy">
              Are you sure you want to delete <strong>{confirmTarget.file_name}</strong>? Parsed data
              for this file will be removed as well.
            </p>
            <div className="modal-actions resume-delete-modal-actions">
              <button
                className="ghost-btn"
                onClick={closeDeleteModal}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-btn"
                disabled={deleting}
                onClick={handleDeleteConfirmed}
                type="button"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
