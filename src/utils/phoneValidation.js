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
  if (!String(countryCode || "").trim()) {
    return "Choose a country code above before entering your phone number.";
  }
  return normalizeCountryCode(countryCode) === "91"
    ? "India: enter 10 digits (no country code in this field)."
    : "Digits only; up to 15 digits for this country.";
}
