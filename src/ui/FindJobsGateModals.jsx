import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { uploadResume } from "../api/resumeApi";
import { ModalLayer } from "./ModalLayer";
import { ResumeExtractChoice } from "./ResumeExtractChoice";

export function FindJobsResumeGateModal({ open, onUploaded }) {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedResume, setUploadedResume] = useState(null);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      toast.error("Please choose a file to upload.");
      return;
    }
    setUploading(true);
    try {
      const response = await uploadResume({ file, fileName });
      toast.success(response.message || "Resume uploaded");
      setUploadedResume(response.data || { file_name: fileName || file.name });
      setFile(null);
    } catch (err) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function finishExtract() {
    setUploadedResume(null);
    onUploaded?.();
  }

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div aria-labelledby="find-jobs-resume-gate-title" aria-modal="true" className="modal-card resume-upload-modal-card" role="dialog">
        <div className="resume-upload-modal-header">
          <h3 id="find-jobs-resume-gate-title">
            {uploadedResume ? "Extract resume data?" : "Add your resume first"}
          </h3>
        </div>
        {uploadedResume ? (
          <ResumeExtractChoice
            onSkip={(opts) => {
              if (opts?.extracted) {
                finishExtract();
                return;
              }
              navigate("/app/resumes");
            }}
            resume={uploadedResume}
            skipLabel="Skip extract for now"
          />
        ) : (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Find Your Jobs uses your resume and apply profile to search and structure roles. Upload a CV
              to continue (same flow as after login).
            </p>
            <form className="form-grid" onSubmit={handleSubmit}>
              <label>
                Resume file (.pdf, .doc, .docx)
                <input
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="input"
                  onChange={(event) => {
                    const selected = event.target.files?.[0] || null;
                    setFile(selected);
                    setFileName(selected?.name || "");
                  }}
                  type="file"
                />
              </label>
              <label>
                Display file name (optional)
                <input className="input" onChange={(e) => setFileName(e.target.value)} value={fileName} />
              </label>
              <div className="modal-actions resume-upload-modal-actions">
                <Link className="ghost-btn" to="/app/resumes">
                  Open Resumes
                </Link>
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

export function FindJobsParseGateModal({ open, resume, onDone }) {
  const navigate = useNavigate();
  if (!open || !resume?.id) return null;

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div aria-labelledby="find-jobs-parse-gate-title" aria-modal="true" className="modal-card resume-upload-modal-card" role="dialog">
        <div className="resume-upload-modal-header">
          <h3 id="find-jobs-parse-gate-title">Extract resume data</h3>
        </div>
        <ResumeExtractChoice
          onSkip={(opts) => {
            if (opts?.extracted) {
              onDone?.();
              return;
            }
            navigate("/app/resumes");
          }}
          resume={resume}
          skipLabel="I'll do this on Resumes page"
        />
      </div>
    </ModalLayer>
  );
}

export function FindJobsApplyProfileGateModal({ open, onContinue }) {
  const navigate = useNavigate();
  if (!open) return null;

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div aria-labelledby="find-jobs-profile-gate-title" aria-modal="true" className="modal-card resume-upload-modal-card" role="dialog">
        <div className="resume-upload-modal-header">
          <h3 id="find-jobs-profile-gate-title">Complete your apply profile</h3>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Add role, company, or experience in <strong>Apply Profile</strong> so searches and job matching
          align with your background (same data the extension uses for autofill context).
        </p>
        <div className="modal-actions resume-upload-modal-actions">
          <button className="ghost-btn" onClick={() => onContinue?.()} type="button">
            Refresh status
          </button>
          <button
            className="primary-btn"
            onClick={() => {
              navigate("/app/apply-profile");
            }}
            type="button"
          >
            Open Apply Profile
          </button>
        </div>
      </div>
    </ModalLayer>
  );
}