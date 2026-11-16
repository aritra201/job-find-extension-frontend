/** Map IANA timezone → country name matching GET /countries. */
export function detectCountryFromTimezone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const map = {
    "Asia/Kolkata": "India",
    "Asia/Calcutta": "India",
    "America/New_York": "United States",
    "America/Chicago": "United States",
    "America/Los_Angeles": "United States",
    "America/Denver": "United States",
    "America/Phoenix": "United States",
    "Europe/London": "United Kingdom",
    "Europe/Berlin": "Germany",
    "Europe/Paris": "France",
    "Asia/Singapore": "Singapore",
    "Australia/Sydney": "Australia",
  };
  return map[tz] || "India";
}