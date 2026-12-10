import {
  getCustomerAccessToken,
} from "./customerAuthApi.js";
const API_BASE = "/api/reservations";

async function request(path, signal) {
  const response = await fetch(
    `${API_BASE}${path}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal,
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to load reservations."
    );
  }

  return data;
}

export function getPublicExperiences(signal) {
  return request("/experiences", signal);
}

export function getAvailability(
  { date, guests, time = "all" },
  signal
) {
  const params = new URLSearchParams({
    date,
    guests: String(guests),
    time,
  });

  return request(
    `/availability?${params.toString()}`,
    signal
  );
}
export async function submitGuestReservation(
  body,
  authenticated = false
) {
  const token = authenticated
    ? await getCustomerAccessToken()
    : null;

  if (authenticated && !token) {
    throw new Error(
      "Your session has expired. Please sign in again."
    );
  }

  const response = await fetch(
    `${API_BASE}/checkout`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
      body: JSON.stringify(body),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to submit reservation."
    );
  }

  return data;
}