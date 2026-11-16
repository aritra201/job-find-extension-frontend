const ACCESS_TOKEN_KEY = "hirereach_access_token";
const REFRESH_TOKEN_KEY = "hirereach_refresh_token";

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function hasRefreshToken() {
  return Boolean(getRefreshToken());
}

export function setSessionTokens(accessToken, refreshToken) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearSessionTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("hirereach:session-cleared"));
  }
}

export function hasSessionTokens() {
  return Boolean(getAccessToken() && getRefreshToken());
}

/** Per-user: user closed the upload modal for this browser session. Cleared on logout. */
const RESUME_PROMPT_PREFIX = "hirereach_resume_upload_dismissed_uid_";

export function isResumeUploadPromptDismissed(userId) {
  const id = userId != null ? String(userId) : "";
  if (!id) return false;
  try {
    return sessionStorage.getItem(RESUME_PROMPT_PREFIX + id) === "1";
  } catch {
    return false;
  }
}

export function setResumeUploadPromptDismissed(userId) {
  const id = userId != null ? String(userId) : "";
  if (!id) return;
  try {
    sessionStorage.setItem(RESUME_PROMPT_PREFIX + id, "1");
  } catch {
    /* ignore */
  }
}

export function clearResumeUploadPromptDismissed() {
  try {
    const keys = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(RESUME_PROMPT_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
