function normalizeCountryCode(countryCode) {
  return String(countryCode || "").replace(/\D/g, "");
}

export function getPhoneNumberMaxLength(countryCode) {
  return normalizeCountryCode(countryCode) === "91" ? 10 : 15;
}

export function sanitizePhoneNumber(value, countryCode) {
  const digitsOnly = String(value || "").replace(/\D/g, "");
  return digitsOnly.slice(0, getPhoneNumberMaxLength(countryCode));
}

export function getPhoneNumberHelperText(countryCode) {
  return normalizeCountryCode(countryCode) === "91"
}
