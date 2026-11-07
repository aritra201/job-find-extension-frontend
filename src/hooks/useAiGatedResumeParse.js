import { useCallback, useState } from "react";
import { toast } from "react-toastify";
import { startResumeParse } from "../api/resumeApi";
import { getApiErrorCode, getUserAiConfig } from "../api/userAiConfigApi";
import { AI_KEY_ERROR_CODES } from "../constants/aiModels";

export function useAiGatedResumeParse() {
  const [setupOpen, setSetupOpen] = useState(false);
  const [invalidOpen, setInvalidOpen] = useState(false);
  const [invalidMessage, setInvalidMessage] = useState("");
  const [pendingResumeId, setPendingResumeId] = useState(null);
  const [busy, setBusy] = useState(false);

  const closeSetup = useCallback(() => {
    setSetupOpen(false);
    setPendingResumeId(null);
  }, []);

  const closeInvalid = useCallback(() => {
    setInvalidOpen(false);
    setInvalidMessage("");
  }, []);

  const runParse = useCallback(async (resumeId) => {
    setBusy(true);
    try {
      const response = await startResumeParse(resumeId);
      toast.success(response.message || "Resume extraction started");
      return response;
    } catch (err) {
      const code = getApiErrorCode(err);
      if (code === AI_KEY_ERROR_CODES.NOT_CONFIGURED) {
        setPendingResumeId(resumeId);
        setSetupOpen(true);
        return null;
      }
      if (code === AI_KEY_ERROR_CODES.INVALID) {
        setInvalidMessage(err.message || "Your API key was rejected.");
        setPendingResumeId(resumeId);
        setInvalidOpen(true);
        return null;
      }
      toast.error(err.message || "Could not start extraction");
      throw err;
    } finally {
      setBusy(false);
    }
  }, []);

  const requestParse = useCallback(
    async (resumeId) => {
      try {
        const cfg = await getUserAiConfig();
        if (!cfg.data?.has_api_key) {
          setPendingResumeId(resumeId);
          setSetupOpen(true);
          return null;
        }
        return runParse(resumeId);
      } catch (err) {
        toast.error(err.message || "Could not verify AI settings");
        return null;
      }
    },
    [runParse],
  );

  const onKeysSaved = useCallback(async () => {
    const id = pendingResumeId;
    setSetupOpen(false);
    setPendingResumeId(null);
    if (id != null) {
      return runParse(id);
    }
    return null;
  }, [pendingResumeId, runParse]);

  const openEditFromInvalid = useCallback(() => {
    closeInvalid();
    setSetupOpen(true);
  }, [closeInvalid]);

  return {
    busy,
    setupOpen,
    invalidOpen,
    invalidMessage,
    closeSetup,
    closeInvalid,
    requestParse,
    onKeysSaved,
    openEditFromInvalid,
  };
}
