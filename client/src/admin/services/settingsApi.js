import { adminRequest } from './adminApi.js';

export function getBookingSettings(signal) {
  return adminRequest('/settings', { signal });
}

export function getVenueSettings(venueId, signal) {
  return adminRequest(`/settings/${venueId}`, { signal });
}

export function saveVenueSettings(venueId, settings) {
  return adminRequest(`/settings/${venueId}`, {
    method: 'PUT',
    body: settings,
    csrf: true,
  });
}