import { apiRequest } from "./http";

/**
 * @param {{ job_id?: number, company_id?: number, limit?: number }} [query]
 */
export function listCompanyContacts(query = {}) {
  const params = new URLSearchParams();
  if (query.job_id != null) params.set("job_id", String(query.job_id));
  if (query.company_id != null) params.set("company_id", String(query.company_id));
  if (query.limit != null) params.set("limit", String(query.limit));
  const qs = params.toString();
  return apiRequest(`/company-contacts${qs ? `?${qs}` : ""}`, { auth: true });
}

/** @param {number} companyId */
export function listCompanyContactsByCompanyPath(companyId) {
  return apiRequest(`/company-contacts/company/${companyId}`, { auth: true });
}

/** @param {Record<string, unknown>} payload */
export function captureCompanyContacts(payload) {
  return apiRequest("/company-contacts/capture", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

/** @param {number} contactId @param {boolean} selected */
export function selectCompanyContact(contactId, selected) {
  return apiRequest(`/company-contacts/${contactId}/select`, {
    method: "POST",
    auth: true,
    body: JSON.stringify({ selected }),
  });
}
