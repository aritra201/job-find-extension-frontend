import { apiRequest } from "./http";

export function getUserAiConfig() {
  return apiRequest("/users/me/ai-config", { auth: true });
}

export function createUserAiConfig(body) {
  return apiRequest("/users/me/ai-config", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ ...body, set_active: true }),
  });
}

export function saveUserAiConfig(body) {
  return createUserAiConfig(body);
}

export function activateUserAiConfig(id) {
  return apiRequest(`/users/me/ai-config/${id}/activate`, {
    method: "PATCH",
    auth: true,
  });
}

export function deactivateUserAiConfig(id) {
  return apiRequest(`/users/me/ai-config/${id}/deactivate`, {
    method: "PATCH",
    auth: true,
  });
}

export function deleteUserAiConfig(id) {
  return apiRequest(`/users/me/ai-config/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export function updateUserAiConfig(id, body) {
  return apiRequest(`/users/me/ai-config/${id}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });
}

export function revealUserAiConfigKey(id) {
  return apiRequest(`/users/me/ai-config/${id}/reveal`, { auth: true });
}

export function getApiErrorCode(error) {
  const code = error?.payload?.data?.code;
  if (code) return code;
  const msg = String(error?.message || "").toLowerCase();
  if (msg.includes("api key config")) return "AI_KEY_NOT_CONFIGURED";
  if (msg.includes("api key was rejected")) return "AI_KEY_INVALID";
  return null;
}
