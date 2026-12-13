import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getUserAiConfig } from "../api/userAiConfigApi";
import { AiKeyAddModal } from "../ui/AiKeyModals";
import { AiKeyList } from "../ui/AiKeyList";
import { providerLabel } from "../constants/aiModels";

export function ApiKeyConfigPage() {
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [summary, setSummary] = useState({ items: [], active: null, has_api_key: false });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getUserAiConfig();
      setSummary(response.data || { items: [], active: null, has_api_key: false });
    } catch (err) {
      toast.error(err.message || "Could not load API keys");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="section-stack ai-key-config-page">
      <header className="section-head ai-key-page-head">
        <div className="ai-key-page-head-copy">
          <h2>API Key Config</h2>
          <p>
            One key is <strong>active</strong> at a time for resume parsing, job analysis, and other AI
            features.
          </p>
          <p className="ai-key-provider-note muted" role="note">
            <strong>Note:</strong> Job match scores are computed from resume and job embeddings using your
            active provider. If you change provider (for example Gemini ↔ OpenAI), re-upload and parse your
            resume for the best matching scores; use <strong>Retry Analysis</strong> on jobs when you want
            scores refreshed.
          </p>
        </div>
        <button className="primary-btn" onClick={() => setAddOpen(true)} type="button">
          Add API key
        </button>
      </header>

      {summary.active ? (
        <div className="ai-key-active-banner" role="status">
          <span className="ai-key-active-banner-label">In use now</span>
          <strong>
            {summary.active.key_name} · {providerLabel(summary.active.ai_provider)} · {summary.active.api_model}
          </strong>
        </div>
      ) : !loading ? (
        <div className="ai-key-active-banner ai-key-active-banner--warn" role="status">
          <span className="ai-key-active-banner-label">No active key</span>
          <span>Add a key to run AI features.</span>
        </div>
      ) : null}

      <article className="card ai-key-panel ai-key-panel--list">
        <div className="ai-key-panel-head">
          <h3>Your API keys</h3>
          {!loading ? (
            <span className="ai-key-panel-count muted">
              {summary.items.length} {summary.items.length === 1 ? "key" : "keys"}
            </span>
          ) : null}
        </div>
        {loading ? <p className="muted">Loading…</p> : <AiKeyList items={summary.items} onChanged={load} />}
      </article>

      {addOpen ? <AiKeyAddModal onClose={() => setAddOpen(false)} onSaved={load} /> : null}
    </section>
  );
}
