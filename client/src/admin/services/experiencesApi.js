import { adminRequest } from "./adminApi";

export function getExperiences(signal) {
  return adminRequest("/experiences", { signal });
}

export function getExperienceOptions(signal) {
  return adminRequest("/experiences/options", { signal });
}

export function getExperience(id, signal) {
  return adminRequest(`/experiences/${id}`, { signal });
}

export function createExperience(body) {
  return adminRequest("/experiences", {
    method: "POST",
    body,
    csrf: true,
  });
}

export function updateExperience(id, body) {
  return adminRequest(`/experiences/${id}`, {
    method: "PATCH",
    body,
    csrf: true,
  });
}

export function updateExperienceStatus(id, isActive) {
  return adminRequest(`/experiences/${id}/status`, {
    method: "PATCH",
    body: { is_active: isActive },
    csrf: true,
  });
}

export function saveExperienceSchedules(id, slotIds) {
  return adminRequest(`/experiences/${id}/time-slots`, {
    method: "PUT",
    body: { time_slot_ids: slotIds },
    csrf: true,
  });
}