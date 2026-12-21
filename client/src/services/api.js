const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001/api';

// This obtains the request token required by the API before a visitor submits a form.
async function getCsrfToken() {
  const response = await fetch(`${apiBaseUrl}/csrf-token`, { credentials: 'include' });
  if (!response.ok) throw new Error('Unable to prepare the form. Please try again.');
  return response.json();
}

// This sends a validated inquiry while including the CSRF token that protects the request.
export async function submitInquiry(inquiry) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/inquiries`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
    body: JSON.stringify(inquiry),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to send your inquiry.');
  return payload;
}

// This sends a corporate proposal request through the same CSRF-protected API pattern.
export async function submitMeeting(meeting) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/meetings`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(meeting) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to send your proposal request.');
  return payload;
}

// This sends login credentials over HTTPS-ready JSON while including the CSRF token required by the API.
export async function login(credentials) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/login`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(credentials) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to log in.');
  return payload;
}

// This asks the API to deliver a login code after the password has already been verified.
export async function sendVerificationCode(details) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/send-code`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(details) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to send a verification code.');
  return payload;
}

// This submits the one-time email code and lets the server establish the authenticated session.
export async function verifyVerificationCode(details) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/verify-code`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(details) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to verify the code.');
  return payload;
}

// This sends new account details with the CSRF token; the server hashes the password and stores it in PostgreSQL.
export async function register(details) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/register`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(details) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to create your account.');
  return payload;
}

// This asks the server to issue a one-time reset token without exposing whether the email has an account.
export async function requestPasswordReset(email) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/forgot-password`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify({ email }) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to request password reset.');
  return payload;
}

// This sends the one-time token and new password so the server can atomically replace the stored password hash.
export async function resetPassword(details) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/reset-password`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify(details) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to reset password.');
  return payload;
}

// This sends the one-time email token to the API so the account can be marked verified in PostgreSQL.
export async function confirmEmail(token) {
  const { csrfToken } = await getCsrfToken();
  const response = await fetch(`${apiBaseUrl}/auth/confirm-email`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken }, body: JSON.stringify({ token }) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message ?? 'Unable to confirm email.');
  return payload;
}

// Centralized website inquiry submission.
// Same-origin requests support both Vite and Vercel.
export async function submitWebsiteInquiry(inquiryType, values) {
  const isMeeting = inquiryType === 'meetings';

  const inquiry = {
    inquiry_type: inquiryType,
    full_name: isMeeting ? values.contactPerson : values.name,
    email: values.email,
    phone: values.contactNumber,
    event_type: isMeeting
      ? 'Meeting / Corporate Event'
      : values.eventType,
    event_date: values.eventDate,
    guest_count: isMeeting ? values.paxNum : values.guestCount,
    company_name: isMeeting ? values.companyName : null,
    event_time: isMeeting ? values.eventTime : null,
    message: isMeeting ? values.otherReq : null,
  };

  const csrfResponse = await fetch('/api/csrf-token', {
    credentials: 'include',
    cache: 'no-store',
  });

  if (!csrfResponse.ok) {
    throw new Error(
      'Unable to prepare your inquiry. Please try again.'
    );
  }

  const { csrfToken } = await csrfResponse.json();

  if (!csrfToken) {
    throw new Error(
      'Unable to prepare your inquiry. Please refresh the page.'
    );
  }

  const response = await fetch('/api/website-inquiries', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken,
    },
    body: JSON.stringify(inquiry),
  });

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error(
      'Unable to confirm your inquiry. Please contact our team before submitting again.'
    );
  }

  if (!response.ok) {
    const fieldLabels = {
      full_name: 'Name',
      email: 'Email',
      phone: 'Contact number',
      event_type: 'Event type',
      event_date: 'Event date',
      guest_count: 'Number of guests',
      company_name: 'Company name',
      event_time: 'Event time',
      message: 'Other requirements',
    };

    const errors = Object.entries(payload.errors ?? {})
      .map(([field, message]) =>
        `${fieldLabels[field] ?? field}: ${message}`
      )
      .join(' ');

    throw new Error(
      errors ||
      payload.message ||
      'Unable to submit your inquiry. Please try again.'
    );
  }

  if (!payload.reference_number) {
    throw new Error(
      'Unable to confirm your inquiry. Please contact our team before submitting again.'
    );
  }

  return payload;
}
