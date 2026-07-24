const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+\d][\d\s()-]{6,24}$/;

// This validates every visitor-provided field before the server attempts to send an email.
export function validateInquiry(body) {
  const cleaned = {
    name: String(body.name ?? '').trim(), age: Number(body.age), address: String(body.address ?? '').trim(),
    email: String(body.email ?? '').trim().toLowerCase(), contactNumber: String(body.contactNumber ?? '').trim(),
    eventType: String(body.eventType ?? '').trim(), guestCount: Number(body.guestCount), eventDate: String(body.eventDate ?? '').trim(),
  };
  const errors = {};
  if (!cleaned.name || cleaned.name.length > 100) errors.name = 'Name must be 1 to 100 characters.';
  if (!Number.isInteger(cleaned.age) || cleaned.age < 1 || cleaned.age > 120) errors.age = 'Age must be between 1 and 120.';
  if (!cleaned.address || cleaned.address.length > 250) errors.address = 'Address must be 1 to 250 characters.';
  if (!emailPattern.test(cleaned.email) || cleaned.email.length > 254) errors.email = 'Email address is invalid.';
  if (!phonePattern.test(cleaned.contactNumber)) errors.contactNumber = 'Contact number is invalid.';
  if (!cleaned.eventType || cleaned.eventType.length > 80) errors.eventType = 'Event type is invalid.';
  if (!Number.isInteger(cleaned.guestCount) || cleaned.guestCount < 1 || cleaned.guestCount > 10000) errors.guestCount = 'Guest count must be between 1 and 10,000.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned.eventDate)) errors.eventDate = 'Event date is invalid.';
  return { errors, cleaned };
}
