/** Treat accounts newer than this as "just signed up" for dashboard greeting. */
const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

export function getUserCreatedAtMs(user) {
  const raw = user?.created_at ?? user?.createdAt;
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function isNewAccountUser(user, nowMs = Date.now()) {
  const createdMs = getUserCreatedAtMs(user);
  if (createdMs == null) return false;
  return nowMs - createdMs < NEW_ACCOUNT_MS;
}

export function getDashboardWelcomeLine(user) {
  const name =
    String(user?.first_name || "").trim() ||
    String(user?.last_name || "").trim() ||
    "Job Seeker";
  const prefix = isNewAccountUser(user) ? "Welcome" : "Welcome back";
  return `${prefix}, ${name}.`;
}