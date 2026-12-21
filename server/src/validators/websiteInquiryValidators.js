export const inquirySources = Object.freeze({
  activities: '/Home/Activities',
  experiences: '/Home/Experiences',
  offers: '/Home/Offers',
  meetings: '/Home/Meetings',
  social_events: '/Home/SocialEvents',
  weddings: '/Home/Weddings',
});

export const inquiryStatuses = Object.freeze([
  'new',
  'in_progress',
  'contacted',
  'completed',
  'closed',
]);

export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateWebsiteInquiry(body) {
  const errors = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      errors: { body: 'Invalid inquiry details.' },
      data: null,
    };
  }

  function readText(key, max, required = false) {
    const raw = body[key];

    if (raw === undefined || raw === null || raw === '') {
      if (required) errors[key] = 'This field is required.';
      return null;
    }

    if (typeof raw !== 'string') {
      errors[key] = 'Invalid text value.';
      return null;
    }

    const value = raw.trim();

    if (required && !value) {
      errors[key] = 'This field is required.';
    }

    if (value.length > max) {
      errors[key] = `Maximum ${max} characters allowed.`;
    }

    if (value.includes('\u0000')) {
      errors[key] = 'Invalid characters.';
    }

    return value || null;
  }

  const inquiryType = readText('inquiry_type', 30, true);

  if (!Object.hasOwn(inquirySources, inquiryType)) {
    errors.inquiry_type = 'Invalid inquiry category.';
  }

  const isMeeting = inquiryType === 'meetings';

  const fullName = readText('full_name', 100, true);
  const email = readText('email', 254, true)?.toLowerCase();
  const phone = readText('phone', 30, true);

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (phone && (
    !/^[+\d][\d\s()-]{6,29}$/.test(phone) ||
    phone.replace(/\D/g, '').length < 7 ||
    phone.replace(/\D/g, '').length > 15
  )) {
    errors.phone = 'Please provide a valid contact number.';
  }

  const companyName = readText('company_name', 150, isMeeting);
  const eventType = readText('event_type', 150, !isMeeting);
  const eventDate = readText('event_date', 10, true);
  const eventTime = readText('event_time', 5, isMeeting);
  const message = readText('message', 2000, isMeeting);

  if (eventDate) {
    const parsed = new Date(`${eventDate}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== eventDate ||
      Number(eventDate.slice(0, 4)) < 1900
    ) {
      errors.event_date = 'Please provide a valid event date.';
    }
  }

  if (eventTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime)) {
    errors.event_time = 'Please provide a valid event time.';
  }

  const rawGuests = body.guest_count;

  const guestCount =
    typeof rawGuests === 'number' ||
    (typeof rawGuests === 'string' && /^\d+$/.test(rawGuests))
      ? Number(rawGuests)
      : NaN;

  if (
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 10000
  ) {
    errors.guest_count = 'Guest count must be between 1 and 10000.';
  }

  if (Object.keys(errors).length) {
    return { errors, data: null };
  }

  return {
    errors: {},
    data: {
      inquiry_type: inquiryType,
      full_name: fullName,
      email,
      phone,
      company_name: companyName,
      event_type: eventType || 'Meeting / Corporate Event',
      event_date: eventDate,
      event_time: eventTime,
      guest_count: guestCount,
      message,
      source_page: inquirySources[inquiryType],
    },
  };
}
