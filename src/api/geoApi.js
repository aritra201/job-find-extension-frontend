import { apiRequest } from "./http";

export function fetchCountries() {
  return apiRequest("/countries", { method: "GET" });
}

export function fetchCities() {
  return apiRequest("/cities", { method: "GET" });
}