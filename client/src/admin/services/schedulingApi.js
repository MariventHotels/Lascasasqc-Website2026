import { adminRequest } from './adminApi.js';

export function getSchedulingRecords(type, venueId, signal) {
  return adminRequest(
    `/${type}?venue_id=${encodeURIComponent(venueId)}`,
    { signal }
  );
}

export function createSchedulingRecord(type, details) {
  return adminRequest(`/${type}`, {
    method: 'POST',
    body: details,
    csrf: true,
  });
}

export function updateSchedulingRecord(type, id, details) {
  return adminRequest(`/${type}/${id}`, {
    method: 'PATCH',
    body: details,
    csrf: true,
  });
}

export function updateSchedulingStatus(type, id, isActive) {
  return adminRequest(`/${type}/${id}/status`, {
    method: 'PATCH',
    body: { is_active: isActive },
    csrf: true,
  });
}