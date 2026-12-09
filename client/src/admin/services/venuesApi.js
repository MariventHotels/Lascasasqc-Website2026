import { adminRequest } from './adminApi.js';

export function getVenues(signal) {
  return adminRequest('/venues', { signal });
}

export function createVenue(details) {
  return adminRequest('/venues', {
    method: 'POST',
    body: details,
    csrf: true,
  });
}

export function updateVenue(id, details) {
  return adminRequest(`/venues/${id}`, {
    method: 'PATCH',
    body: details,
    csrf: true,
  });
}

export function updateVenueStatus(id, isActive) {
  return adminRequest(`/venues/${id}/status`, {
    method: 'PATCH',
    body: {
      is_active: isActive,
    },
    csrf: true,
  });
}