
import { adminRequest } from './adminApi.js';

const BASE = '/reservations';

export function getReservations(signal) {
  return adminRequest(BASE, { signal });
}

export function getReservationOptions(signal) {
  return adminRequest(`${BASE}/options`, { signal });
}

export function getReservation(id, signal) {
  return adminRequest(`${BASE}/${id}`, { signal });
}

export function createManualReservation(details) {
  return adminRequest(BASE, {
    method: 'POST',
    body: details,
    csrf: true,
  });
}

export function approveReservation(id) {
  return adminRequest(`${BASE}/${id}/approve`, {
    method: 'PATCH',
    body: {},
    csrf: true,
  });
}

export function declineReservation(id, reason) {
  return adminRequest(`${BASE}/${id}/decline`, {
    method: 'PATCH',
    body: { reason },
    csrf: true,
  });
}

export function completeReservation(id) {
  return adminRequest(`${BASE}/${id}/complete`, {
    method: 'PATCH',
    body: {},
    csrf: true,
  });
}
export function createReservationPaymentLink(id) {
  return adminRequest(
    `/reservations/${id}/payment-link`,
    {
      method: "POST",
      csrf: true,
    }
  );
}

export function sendReservationPaymentEmail(id) {
  return adminRequest(
    `/reservations/${id}/send-payment-email`,
    {
      method: 'POST',
      csrf: true,
    }
  );
}