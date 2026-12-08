import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useWatchResumeParsed } from "../hooks/useWatchResumeParsed";
import { ApplyProfileResumeSyncModal } from "../ui/ApplyProfileResumeSyncModal";
import { resumeParseUserMessage } from "../utils/resumeParseUserMessage";

const ResumeParseSyncContext = createContext({
  /** @type {(resumeId: number) => void} */
  watchResumeParse: () => {},
});

export function useResumeParseSync() {
  return useContext(ResumeParseSyncContext);
}

export function ResumeParseSyncProvider({ children }) {
  const [watchId, setWatchId] = useState(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const { status: parseStatus, errorMessage: parseErrorMessage } = useWatchResumeParsed(watchId);

  const watchResumeParse = useCallback((resumeId) => {
    if (!resumeId) return;
    setWatchId(resumeId);
    setOfferOpen(false);
  }, []);

  useEffect(() => {
    if (!watchId || parseStatus !== "parsed") return;
    setOfferOpen(true);
  }, [watchId, parseStatus]);

  useEffect(() => {
    if (!watchId || parseStatus !== "failed") return;
    toast.error(resumeParseUserMessage(parseErrorMessage), { autoClose: 12000 });
    setWatchId(null);
    setOfferOpen(false);
  }, [watchId, parseStatus, parseErrorMessage]);

  function closeAll() {
    setOfferOpen(false);
    setWatchId(null);
  }

  return (
    <ResumeParseSyncContext.Provider value={{ watchResumeParse }}>
      {children}
      {offerOpen && watchId ? (
        <ApplyProfileResumeSyncModal
          initialStep="prompt"
          onClose={closeAll}
          onSaved={closeAll}
          resumeId={watchId}
        />
      ) : null}
    </ResumeParseSyncContext.Provider>
  );
}