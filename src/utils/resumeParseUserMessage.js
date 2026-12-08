/** Maps API/stored resume parse errors to short user-facing toast copy. */
export function resumeParseUserMessage(raw) {
  const msg = typeof raw === "string" ? raw.trim() : "";
  const lower = msg.toLowerCase();

  if (!msg) {
    return "We couldn't extract your resume. Check API Key Config and try again from Resumes.";
  }

  if (
    lower.includes("no longer available") ||
    (lower.includes("404") && lower.includes("models/")) ||
    (lower.includes("model") && lower.includes("not found"))
  ) {
    if (lower.includes("gemini") || lower.includes("generativelanguage")) {
      return "That Gemini model isn't available on your key. In API Key Config, choose gemini-3.5-flash-lite (or newer), save, then tap Retry extract.";
    }
    return "The selected AI model isn't available. Pick another model in API Key Config, then retry.";
  }

  if (lower.includes("quota") || lower.includes("rate limit") || lower.includes("429")) {
    return "AI rate limit hit. Wait a few minutes or use another API key, then retry extract.";
  }

  if (
    lower.includes("api key") ||
    lower.includes("incorrect api key") ||
    lower.includes("invalid api key") ||
    lower.includes("rejected")
  ) {
    return "Your API key wasn't accepted. Update it in API Key Config, then retry extract.";
  }

  if (
    lower.includes("gemini-3.5-flash-lite") ||
    lower.includes("open api key config") ||
    lower.includes("retry extract")
  ) {
    return msg;
  }

  if (msg.length > 200 || lower.includes("googlegenerativeai") || lower.includes("generatecontent")) {
    return "Resume extraction failed. Check your model and API key in API Key Config, then retry from Resumes.";
  }

  return msg;
}