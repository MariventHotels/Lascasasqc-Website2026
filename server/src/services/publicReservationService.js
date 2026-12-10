
import { supabaseAdmin } from "../config/supabase.js";

export class PublicReservationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const TIMEZONE = "Asia/Manila";

function todayInManila() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function validDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

export async function getPublicExperiences() {
  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .select(`
      id,
      name,
      slug,
      category,
      short_description,
      description,
      inclusions,
      image_url,
      adult_price,
      child_price,
      currency,
      pricing_type,
      duration_minutes,
      min_guests,
      max_guests,
      payment_required,
      payment_type,
      deposit_amount,
      deposit_type,
      terms_and_conditions,
      cancellation_policy,
      is_featured,
      booking_enabled,
      dining_venues!inner (
        id,
        name,
        slug,
        is_active
      )
    `)
    .eq("is_active", true)
    .eq("dining_venues.is_active", true)
    .order("sort_order")
    .order("name");

  if (error) {
    throw new PublicReservationError(
      "Unable to load dining experiences.",
      500
    );
  }

  return data || [];
}

export async function searchAvailability(query) {
  const date = query.date;
  const guests = Number(query.guests);
  const time = query.time || "all";

  if (!validDate(date) || date < todayInManila()) {
    throw new PublicReservationError(
      "Please select a valid reservation date."
    );
  }

  if (
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > 10000
  ) {
    throw new PublicReservationError(
      "Please select a valid number of guests."
    );
  }

  if (!["all", "lunch", "dinner"].includes(time)) {
    throw new PublicReservationError(
      "Invalid time preference."
    );
  }

  const experiences = await getPublicExperiences();

  if (!experiences.length) {
    return {
      date,
      guests,
      time,
      experiences: [],
    };
  }

  const venueIds = [
    ...new Set(
      experiences.map(item => item.dining_venues.id)
    ),
  ];

  const experienceIds = experiences.map(item => item.id);

  const weekday = new Date(
    `${date}T00:00:00Z`
  ).getUTCDay();

  const [
    settingsResult,
    slotsResult,
    assignmentsResult,
    blocksResult,
    reservationsResult,
  ] = await Promise.all([
    supabaseAdmin
      .from("dining_settings")
      .select("*")
      .in("venue_id", venueIds),

    supabaseAdmin
      .from("dining_time_slots")
      .select("*")
      .in("venue_id", venueIds)
      .eq("day_of_week", weekday)
      .eq("is_active", true)
      .order("start_time"),

    supabaseAdmin
      .from("dining_experience_time_slots")
      .select("experience_id,time_slot_id")
      .in("experience_id", experienceIds),

    supabaseAdmin
      .from("dining_blocked_dates")
      .select("*")
      .in("venue_id", venueIds)
      .eq("blocked_date", date)
      .eq("is_active", true),

    supabaseAdmin
      .from("dining_reservations")
      .select(`
        venue_id,
        start_time,
        end_time,
        guest_count,
        reservation_status
      `)
      .in("venue_id", venueIds)
      .eq("reservation_date", date)
      .in("reservation_status", [
        "pending_payment",
        "confirmed",
        "completed",
        "no_show",
      ]),
  ]);

  const results = [
    settingsResult,
    slotsResult,
    assignmentsResult,
    blocksResult,
    reservationsResult,
  ];

  if (results.some(result => result.error)) {
    throw new PublicReservationError(
      "Unable to check availability.",
      500
    );
  }

  const settings = settingsResult.data || [];
  const slots = slotsResult.data || [];
  const assignments = assignmentsResult.data || [];
  const blocks = blocksResult.data || [];
  const reservations = reservationsResult.data || [];

  const now = Date.now();

  const availability = experiences.map(experience => {
    const venueId = experience.dining_venues.id;

    const venueSettings = settings.find(
      item => item.venue_id === venueId
    );

    const result = {
      ...experience,
      available_slots: [],
    };

    if (
      !venueSettings ||
      !venueSettings.booking_enabled ||
      !experience.booking_enabled
    ) {
      return result;
    }

    const minimumGuests = Math.max(
      experience.min_guests || 1,
      venueSettings.min_guests || 1
    );

    const maximumGuests = Math.min(
      experience.max_guests ?? Infinity,
      venueSettings.max_guests ?? Infinity
    );

    if (
      guests < minimumGuests ||
      guests > maximumGuests
    ) {
      return result;
    }

    const assignedIds = new Set(
      assignments
        .filter(item =>
          item.experience_id === experience.id
        )
        .map(item => item.time_slot_id)
    );

    result.available_slots = slots
      .filter(slot =>
        slot.venue_id === venueId &&
        assignedIds.has(slot.id)
      )
      .filter(slot => {
        const start = new Date(
          `${date}T${slot.start_time}+08:00`
        ).getTime();

        if (start <= now) return false;

        const noticeHours =
          venueSettings.minimum_notice_hours || 0;

        if (
          start < now + noticeHours * 3600000
        ) {
          return false;
        }

        if (venueSettings.advance_booking_days != null) {
          const today = Date.parse(
            `${todayInManila()}T00:00:00Z`
          );

          const requested = Date.parse(
            `${date}T00:00:00Z`
          );

          if (
            requested - today >
            venueSettings.advance_booking_days * 86400000
          ) {
            return false;
          }
        }

        if (
          time === "lunch" &&
          (
            slot.start_time < "10:00:00" ||
            slot.start_time >= "15:00:00"
          )
        ) {
          return false;
        }

        if (
          time === "dinner" &&
          slot.start_time < "17:00:00"
        ) {
          return false;
        }

        const blocked = blocks.some(block => {
          if (block.venue_id !== venueId) {
            return false;
          }

          if (!block.start_time || !block.end_time) {
            return true;
          }

          return overlaps(
            slot.start_time,
            slot.end_time,
            block.start_time,
            block.end_time
          );
        });

        if (blocked) return false;

        const occupied = reservations
          .filter(reservation =>
            reservation.venue_id === venueId &&
            overlaps(
              slot.start_time,
              slot.end_time,
              reservation.start_time,
              reservation.end_time
            )
          )
          .reduce(
            (total, reservation) =>
              total + reservation.guest_count,
            0
          );

        return occupied + guests <= slot.max_capacity;
      })
      .map(slot => ({
        id: slot.id,
        start_time: slot.start_time,
        end_time: slot.end_time,
      }));

    return result;
  });

  return {
    date,
    guests,
    time,
    experiences: availability,
  };
}
