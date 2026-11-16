import { API_BASE_URL } from "../config";
import {
  clearSessionTokens,
  getAccessToken,
  getRefreshToken,
  setSessionTokens,
} from "./session";

const REFRESH_LOCK = "hirereach-token-refresh";
const ACCESS_REFRESH_SKEW_MS = 60_000;

function extractErrorMessage(payload, status) {
  const raw = payload?.message;
  if (typeof raw === "string" && raw.trim()) return raw;
  if (Array.isArray(raw) && raw.length) return raw.join(", ");
  if (payload?.is_error && typeof payload?.message === "string") {
    return payload.message;
  }
  return `Request failed with status ${status}`;
}

async function parseResponseOrThrow(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.is_error) {
    const message = extractErrorMessage(payload, response.status);
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

function getJwtExpiryMs(token) {
  try {
    const segment = token.split(".")[1];
    if (!segment) return null;
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(normalized));
    if (typeof json.exp !== "number") return null;
    return json.exp * 1000;
  } catch {
    return null;
  }
}

function accessTokenShouldRefresh(accessToken) {
  if (!accessToken) return false;
  const expMs = getJwtExpiryMs(accessToken);
  if (!expMs) return false;
  return Date.now() >= expMs - ACCESS_REFRESH_SKEW_MS;
}

function isRefreshTokenAuthError(error) {
  const status = error?.status;
  const msg = String(error?.message || "").toLowerCase();
  if (status === 401 || status === 403) return true;
  return (
    msg.includes("refresh token") ||
    msg.includes("invalid access token") ||
    msg.includes("unauthorized")
  );
}

let refreshPromise = null;

async function callRefreshEndpoint(refreshToken) {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  const payload = await parseResponseOrThrow(response);
  const accessToken = payload?.data?.accessToken;
  const nextRefreshToken = payload?.data?.refreshToken;
  if (!accessToken || !nextRefreshToken) {
    const err = new Error("Invalid refresh response");
    err.status = 502;
    throw err;
  }
  setSessionTokens(accessToken, nextRefreshToken);
  return accessToken;
}

async function performTokenRefresh() {
  let refreshToken = getRefreshToken();
  if (!refreshToken) {
    const err = new Error("Refresh token missing");
    err.status = 401;
    throw err;
  }

  try {
    return await callRefreshEndpoint(refreshToken);
  } catch (error) {
    const latest = getRefreshToken();
    if (
      isRefreshTokenAuthError(error) &&
      latest &&
      latest !== refreshToken
    ) {
      return await callRefreshEndpoint(latest);
    }
    if (isRefreshTokenAuthError(error)) {
      clearSessionTokens();
    }
    throw error;
  }
}

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const run = async () => {
    if (typeof navigator !== "undefined" && navigator.locks?.request) {
      return navigator.locks.request(REFRESH_LOCK, performTokenRefresh);
    }
    return performTokenRefresh();
  };

  refreshPromise = run().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function buildAuthHeaders(headers, isFormData) {
  const nextHeaders = new Headers(headers || {});

  if (!isFormData && !nextHeaders.has("Content-Type")) {
    nextHeaders.set("Content-Type", "application/json");
  }

  let accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  if (refreshToken && (!accessToken || accessTokenShouldRefresh(accessToken))) {
    accessToken = await refreshAccessToken();
  }

  if (accessToken) {
    nextHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  return nextHeaders;
}

/**
 * @template T
 * @param {string} path
 * @param {RequestInit & { auth?: boolean, retryOn401?: boolean }} [options]
 * @returns {Promise<{is_error:boolean,status:number,message:string,data:T}>}
 */
export async function apiRequest(path, options = {}) {
  const { auth = false, retryOn401 = true, headers, ...rest } = options;
  const isFormData = rest.body instanceof FormData;
  const reqHeaders = auth
    ? await buildAuthHeaders(headers, isFormData)
    : new Headers(headers || {});

  if (!auth && !isFormData && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: reqHeaders,
    });
  } catch (networkError) {
    const err = new Error(
      networkError instanceof Error ? networkError.message : "Network error",
    );
    err.cause = networkError;
    throw err;
  }

  if (auth && response.status === 401 && retryOn401 && getRefreshToken()) {
    await refreshAccessToken();
    const retriedHeaders = await buildAuthHeaders(headers, isFormData);

    const retried = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: retriedHeaders,
    });
    return parseResponseOrThrow(retried);
  }

  return parseResponseOrThrow(response);
}