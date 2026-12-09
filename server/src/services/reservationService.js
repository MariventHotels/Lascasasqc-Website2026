
import { supabaseAdmin } from '../config/supabase.js';

export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ReservationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function getReservationOptions() {
  const [venues, slots] = await Promise.all([
    supabaseAdmin
      .from('dining_venues')
      .select('id,name,slug,is_active')
      .eq('is_active', true)
      .order('name'),

    supabaseAdmin
      .from('dining_time_slots')
      .select('*')
      .eq('is_active', true)
      .order('day_of_week')
      .order('start_time'),
  ]);

  if (venues.error) throw venues.error;
  if (slots.error) throw slots.error;

  return {
    venues: venues.data,
    time_slots: slots.data,
  };
}

function validDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) return false;

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function cleanText(value, max, required = false) {
  if (value === undefined || value === null) {
    value = '';
  }

  if (typeof value !== 'string') {
    throw new ReservationError('Invalid customer details.');
  }

  const text = value.trim();

  if (text.length > max || (required && !text)) {
    throw new ReservationError(
      'Please complete the required customer details.'
    );
  }

  return text || null;
}

export async function createManualReservation(body, adminId) {
  const {
    venue_id,
    time_slot_id,
    reservation_date,
    guest_count,
    reservation_source,
  } = body ?? {};

  if (
    !uuidPattern.test(venue_id ?? '') ||
    !uuidPattern.test(time_slot_id ?? '')
  ) {
    throw new ReservationError('Select a valid venue and time slot.');
  }

  if (![
    'facebook',
    'walk_in',
    'telephone',
    'email',
    'other',
  ].includes(reservation_source)) {
    throw new ReservationError('Invalid reservation source.');
  }

  if (!validDate(reservation_date)) {
    throw new ReservationError('Invalid reservation date.');
  }

  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  if (reservation_date < today) {
    throw new ReservationError('Reservation date cannot be in the past.');
  }

  if (
    !Number.isInteger(guest_count) ||
    guest_count < 1 ||
    guest_count > 10000
  ) {
    throw new ReservationError('Invalid number of guests.');
  }

  const firstName = cleanText(
    body.customer_first_name, 120, true
  );

  const lastName = cleanText(
    body.customer_last_name, 120, true
  );

  const email = cleanText(body.customer_email, 254);
  const phone = cleanText(body.customer_phone, 50);

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ReservationError('Invalid email address.');
  }

  const [venueResult, slotResult, settingsResult] =
    await Promise.all([
      supabaseAdmin
        .from('dining_venues')
        .select('id,is_active')
        .eq('id', venue_id)
        .maybeSingle(),

      supabaseAdmin
        .from('dining_time_slots')
        .select('*')
        .eq('id', time_slot_id)
        .eq('venue_id', venue_id)
        .maybeSingle(),

      supabaseAdmin
        .from('dining_settings')
        .select('*')
        .eq('venue_id', venue_id)
        .maybeSingle(),
    ]);

  for (const result of [
    venueResult,
    slotResult,
    settingsResult,
  ]) {
    if (result.error) throw result.error;
  }

  const venue = venueResult.data;
  const slot = slotResult.data;
  const settings = settingsResult.data;

  if (!venue?.is_active || !slot?.is_active) {
    throw new ReservationError(
      'The selected venue or time slot is inactive.'
    );
  }

  if (!settings) {
    throw new ReservationError(
      'Configure the venue booking settings first.'
    );
  }

  const weekday = new Date(
    `${reservation_date}T00:00:00Z`
  ).getUTCDay();

  if (weekday !== slot.day_of_week) {
    throw new ReservationError(
      'The selected time slot is unavailable on this day.'
    );
  }

  if (
    guest_count < settings.min_guests ||
    (
      settings.max_guests !== null &&
      guest_count > settings.max_guests
    ) ||
    guest_count > slot.max_capacity
  ) {
    throw new ReservationError(
      'Guest count exceeds the configured booking limits.'
    );
  }

  const startsAt = new Date(
    `${reservation_date}T${slot.start_time}+08:00`
  );

  if (startsAt <= new Date()) {
    throw new ReservationError(
      'The selected schedule has already started.'
    );
  }

  const { data: blocks, error: blockError } =
    await supabaseAdmin
      .from('dining_blocked_dates')
      .select('start_time,end_time')
      .eq('venue_id', venue_id)
      .eq('blocked_date', reservation_date)
      .eq('is_active', true);

  if (blockError) throw blockError;

  const blocked = blocks.some(block =>
    !block.start_time ||
    (
      block.start_time < slot.end_time &&
      block.end_time > slot.start_time
    )
  );

  if (blocked) {
    throw new ReservationError(
      'The selected schedule is blocked.'
    );
  }

  if (
    settings.payment_required &&
    (
      settings.reservation_fee === null ||
      Number(settings.reservation_fee) <= 0
    )
  ) {
    throw new ReservationError(
      'Configure the reservation fee first.'
    );
  }

  const feeCents = settings.payment_required
    ? Math.round(Number(settings.reservation_fee) * 100)
    : 0;

  const totalCents =
    settings.fee_type === 'per_person'
      ? feeCents * guest_count
      : feeCents;

  if (
    !Number.isSafeInteger(totalCents) ||
    totalCents > 999999999999
  ) {
    throw new ReservationError('Invalid reservation amount.');
  }

  const { data, error } = await supabaseAdmin
    .from('dining_reservations')
    .insert({
      venue_id,
      time_slot_id,
      reservation_date,
      guest_count,
      reservation_source,
      created_by_admin_id: adminId,

      customer_first_name: firstName,
      customer_last_name: lastName,
      customer_email: email,
      customer_phone: phone,

      start_time: slot.start_time,
      end_time: slot.end_time,

      special_requests: cleanText(
        body.special_requests, 2000
      ),

      occasion: cleanText(body.occasion, 120),

      admin_notes: cleanText(body.admin_notes, 2000),

      reservation_fee: (feeCents / 100).toFixed(2),
      total_amount: (totalCents / 100).toFixed(2),
      currency: 'PHP',

      reservation_status: 'pending_approval',

      payment_status: settings.payment_required
        ? 'unpaid'
        : 'not_required',
    })
    .select('*')
    .single();

  if (error) throw error;

  return data;
}
