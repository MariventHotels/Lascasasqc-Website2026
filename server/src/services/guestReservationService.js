
import { createHash } from "node:crypto";

import { supabaseAdmin } from "../config/supabase.js";

import {
  searchAvailability,
  PublicReservationError,
} from "./publicReservationService.js";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanText(value, max, required = false) {
  if (value == null && !required) return null;

  if (typeof value !== "string") {
    throw new PublicReservationError("Invalid customer information.");
  }

  const result = value.trim();

  if ((required && !result) || result.length > max) {
    throw new PublicReservationError("Invalid customer information.");
  }

  return result || null;
}

function moneyToCents(value) {
  if (value == null) {
    throw new PublicReservationError(
      "The reservation rate has not been configured.",
      409
    );
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new PublicReservationError(
      "Invalid reservation rate.",
      409
    );
  }

  return Math.round(number * 100);
}

function validateBirthday(month, day) {
  if (month == null && day == null) {
    return { month: null, day: null };
  }

  if (month == null || day == null) {
    throw new PublicReservationError(
      "Please select both birthday month and day."
    );
  }

  const m = Number(month);
  const d = Number(day);

  const days = [
    31, 29, 31, 30, 31, 30,
    31, 31, 30, 31, 30, 31,
  ];

  if (
    !Number.isInteger(m) ||
    !Number.isInteger(d) ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > days[m - 1]
  ) {
    throw new PublicReservationError("Invalid birthday.");
  }

  return { month: m, day: d };
}

export async function createGuestReservation(
  body,
  customer = null
) { 
  if (!body || typeof body !== "object") {
    throw new PublicReservationError("Invalid reservation.");
  }

  const {
    experience_id,
    time_slot_id,
    reservation_date,
  } = body;

  if (
    typeof experience_id !== "string" ||
    typeof time_slot_id !== "string" ||
    !UUID.test(experience_id) ||
    !UUID.test(time_slot_id)
  ) {
    throw new PublicReservationError(
      "Invalid experience or time slot."
    );
  }

  const guestCount = Number(body.guest_count);

  if (
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 30
  ) {
    throw new PublicReservationError(
      "Please select a valid guest count."
    );
  }

  const firstName = cleanText(
    body.first_name, 120, true
  );

  const lastName = cleanText(
    body.last_name, 120, true
  );

  const email = cleanText(
  customer ? customer.email : body.email,
  254,
  true
).toLowerCase();

  const phone = cleanText(
    body.phone, 30, true
  ).replace(/[\s()-]/g, "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new PublicReservationError(
      "Please enter a valid email address."
    );
  }

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new PublicReservationError(
      "Please include a valid international phone number."
    );
  }

  if (body.terms_accepted !== true) {
    throw new PublicReservationError(
      "Please accept the reservation terms and conditions."
    );
  }

  const birthday = validateBirthday(
    body.birthday_month,
    body.birthday_day
  );

  const country = cleanText(body.country, 100);
  const requests = cleanText(body.special_requests, 2000);
  const occasion = cleanText(body.occasion, 120);

  const marketingConsent =
    body.marketing_consent === true;

  // Recheck availability on the server.
  const availability = await searchAvailability({
    date: reservation_date,
    guests: guestCount,
    time: "all",
  });

  const experience = availability.experiences.find(
    item => item.id === experience_id
  );

  const slot = experience?.available_slots.find(
    item => item.id === time_slot_id
  );

  if (!experience || !slot) {
    throw new PublicReservationError(
      "This reservation is no longer available. Please select another schedule.",
      409
    );
  }

  const venueId = experience.dining_venues.id;

  const { data: settings, error: settingsError } =
    await supabaseAdmin
      .from("dining_settings")
      .select("*")
      .eq("venue_id", venueId)
      .maybeSingle();

  if (
    settingsError ||
    !settings ||
    !settings.booking_enabled
  ) {
    throw new PublicReservationError(
      "Online reservations are currently unavailable.",
      409
    );
  }

  // Calculate the advance payment on the server.
  // Never trust an amount submitted by the browser.

  let feeCents = 0;
  let totalCents = 0;

  if (experience.payment_required) {
    if (experience.payment_type === "deposit") {
      feeCents = moneyToCents(
        experience.deposit_amount
      );

      totalCents =
        experience.deposit_type === "per_person"
          ? feeCents * guestCount
          : feeCents;
    } else if (experience.payment_type === "full") {
      if (experience.pricing_type === "on_request") {
        throw new PublicReservationError(
          "This experience requires a confirmed quotation.",
          409
        );
      }

      feeCents = moneyToCents(
        experience.adult_price
      );

      totalCents =
        experience.pricing_type === "per_person"
          ? feeCents * guestCount
          : feeCents;
    } else {
      throw new PublicReservationError(
        "Invalid payment configuration.",
        409
      );
    }

    if (
      totalCents <= 0 ||
      !Number.isSafeInteger(totalCents) ||
      totalCents > 999999999999
    ) {
      throw new PublicReservationError(
        "The reservation payment is not configured correctly.",
        409
      );
    }
  }

  const snapshot = {
    experience_id: experience.id,
    name: experience.name,
    category: experience.category,
    adult_price: experience.adult_price,
    child_price: experience.child_price,
    pricing_type: experience.pricing_type,
    payment_required: experience.payment_required,
    payment_type: experience.payment_type,
    deposit_amount: experience.deposit_amount,
    deposit_type: experience.deposit_type,
    inclusions: experience.inclusions,
    terms_and_conditions: experience.terms_and_conditions,
    cancellation_policy: experience.cancellation_policy,
    venue_terms: settings.terms_and_conditions,
    venue_cancellation_policy: settings.cancellation_policy,
  };

  const termsVersion = createHash("sha256")
    .update(JSON.stringify({
      venue_terms: settings.terms_and_conditions,
      venue_cancellation: settings.cancellation_policy,
      experience_terms: experience.terms_and_conditions,
      experience_cancellation: experience.cancellation_policy,
    }))
    .digest("hex");

  const now = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from("dining_reservations")
    .insert({
      venue_id: venueId,
      experience_id: experience.id,
      experience_name: experience.name,
      experience_snapshot: snapshot,
      time_slot_id: slot.id,
      
      customer_user_id: customer?.id || null,
      customer_first_name: firstName,
      customer_last_name: lastName,
      customer_email: email,
      customer_phone: phone,
      customer_country: country,

      birthday_month: birthday.month,
      birthday_day: birthday.day,

      marketing_consent: marketingConsent,
      marketing_consent_at:
        marketingConsent ? now : null,

      reservation_date,
      start_time: slot.start_time,
      end_time: slot.end_time,
      guest_count: guestCount,

      special_requests: requests,
      occasion,

      reservation_fee: feeCents / 100,
      total_amount: totalCents / 100,
      currency: "PHP",

      reservation_source: "website",
      reservation_status: "pending_approval",

      payment_status: experience.payment_required
        ? "unpaid"
        : "not_required",

      terms_accepted_at: now,
      terms_version: termsVersion,
    })
    .select(`
      booking_reference,
      experience_name,
      reservation_date,
      start_time,
      end_time,
      guest_count,
      reservation_status,
      payment_status,
      total_amount,
      currency
    `)
    .single();

  if (error) {
    throw new PublicReservationError(
      "Unable to submit your reservation. Please try again.",
      500
    );
  }

  return data;
}
