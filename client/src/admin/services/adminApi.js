const API_BASE = '/api/admin';

function getCsrfToken() {
  const cookieNames = [
    '__Host-lcqc_admin_csrf',
    'lcqc_admin_csrf',
  ];

  const cookies = document.cookie.split(';');

  for (const name of cookieNames) {
    const cookie = cookies.find((item) =>
      item.trim().startsWith(`${name}=`)
    );

    if (cookie) {
      return decodeURIComponent(
        cookie.trim().slice(name.length + 1)
      );
    }
  }

  return null;
}

export class AdminApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

export async function adminRequest(
  path,
  options = {}
) {
  const {
    method = 'GET',
    body,
    csrf = false,
    signal,
  } = options;

  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (csrf) {
    const token = getCsrfToken();

    if (!token) {
      throw new AdminApiError(
        'Your session has expired. Please sign in again.',
        401
      );
    }

    headers['x-csrf-token'] = token;
  }

  const response = await fetch(
    `${API_BASE}${path}`,
    {
      method,
      headers,
      credentials: 'include',
      cache: 'no-store',
      signal,
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    }
  );

  const payload = await response.json().catch(
    () => null
  );

  if (!response.ok) {
    throw new AdminApiError(
      payload?.message ??
        'Unable to complete the request.',
      response.status
    );
  }

  if (!payload) {
    throw new AdminApiError(
      'Invalid server response.',
      response.status
    );
  }

  return payload;
}

// Admin login
export function adminLogin(email, password) {
  return adminRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

// Retrieve authenticated admin
export function getCurrentAdmin(signal) {
  return adminRequest('/auth/me', {
    signal,
  });
}

// Admin logout
export function adminLogout() {
  return adminRequest('/auth/logout', {
    method: 'POST',
    csrf: true,
  });
}