import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { deleteResume, getResumeById, getResumes, uploadResume } from "../api/resumeApi";
import { StatusPill } from "../ui/StatusPill";
import { bytesToSize } from "../utils/format";

const STATUS_POLL_MS = 2800;

export function ResumesPage() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);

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
    const needsPoll = resumes.some(
      (r) => r.status === "processing" || r.status === "uploaded"
    );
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
      const response = await uploadResume({ file, fileName });
      toast.success(response.message || "Resume uploaded");
      setFile(null);
      setFileName("");
      await loadResumes();
    } catch (err) {
      const message = err.message || "Upload failed";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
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
        <p>Upload and monitor parsing lifecycle with backend status flags.</p>
      </header>

      <form
        className="card form-grid form-grid-two-col resumes-upload-form"
        onSubmit={handleUpload}
      >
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
            required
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
        <button
          className="primary-btn"
          disabled={uploading}
          type="submit"
        >
          {uploading ? "Uploading..." : "Upload resume"}
        </button>
      </form>

      <article className="card resumes-list-card">
        <h3>Resume list</h3>
        {loading ? <p>Loading resumes...</p> : null}
        {!loading && resumes.length === 0 ? <p>No resumes uploaded yet.</p> : null}
        {!loading && resumes.length > 0 ? (
          <div className="table-wrap resumes-table-wrap">
            <table className="table resumes-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Size</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resumes.map((resume) => (
                  <tr key={resume.id}>
                    <td data-label="ID">{resume.id}</td>
                    <td className="resumes-col-name" data-label="Name">
                      {resume.file_name}
                    </td>
                    <td data-label="Status">
                      <StatusPill value={resume.status} />
                    </td>
                    <td data-label="Size">{bytesToSize(resume.file_size)}</td>
                    <td className="inline-actions resumes-col-actions" data-label="Actions">
                      <span className="resumes-action-btns">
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
          <h3>Resume detail #{selectedResume.id}</h3>
          <p>
            <strong>Type:</strong> {selectedResume.file_type || "Unknown"}
          </p>
          <p className="resumes-detail-url-row">
            <strong>URL:</strong>{" "}
            {selectedResume.file_url ? (
              <a
                className="resumes-file-link"
                href={selectedResume.file_url}
                rel="noreferrer"
                target="_blank"
              >
                Open file
              </a>
            ) : (
              "Not available"
            )}
          </p>
          <p>
            <strong>Error message:</strong> {selectedResume.error_message || "None"}
          </p>
          <details>
            <summary>Parsed data JSON</summary>
            <pre className="code-block">{JSON.stringify(selectedResume.parsed_data, null, 2)}</pre>
          </details>
        </article>
      ) : null}

      {confirmTarget ? (
        <div
          className="modal-backdrop"
          role="presentation"
        >
          <div
            aria-modal="true"
            className="modal-card"
            role="dialog"
          >
            <h3>Confirm Resume Delete</h3>
            <p>
              Are you sure you want to delete <strong>{confirmTarget.file_name}</strong>?
            </p>
            <div className="modal-actions">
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
