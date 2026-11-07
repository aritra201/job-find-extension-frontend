import { apiRequest } from "./http";

/** Step 1: { email, password } — sends OTP */
export function signupStart(payload) {
  return apiRequest("/auth/signup/start", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Step 2: { email, otp } — creates account + returns tokens */
export function signupVerifyOtp(payload) {
  return apiRequest("/auth/signup/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function authWithGoogle(payload) {
  return apiRequest("/auth/google", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMe() {
  return apiRequest("/auth/me", { auth: true });
}

export function verifyEmail(token) {
  return apiRequest(`/auth/verify?token=${encodeURIComponent(token)}`, {
    method: "POST",
  });
}

export function resendVerification(payload) {
  return apiRequest("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function forgotPassword(payload) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resetPassword(payload) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout(payload) {
  return apiRequest("/auth/logout", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProfile(payload) {
  return apiRequest("/auth/profile", {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

/** Set or change password. Omit old_password when account has no password yet (Google-only). */
export function changePassword(payload) {
  return apiRequest("/auth/change-password", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

