import { Router } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from "../middleware/adminAuth.js";

const router = Router();

router.use(requireAdmin, requireRole("super_admin", "admin"));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const categories = [
  "dining",
  "buffet",
  "afternoon_tea",
  "heritage_tour",
  "costume_rental",
  "special_event",
  "other",
];

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function text(value, max, required = false) {
  if (value == null && !required) return null;

  if (typeof value !== "string") {
    throw new Error("Invalid text value.");
  }

  const result = value.trim();

  if (result.length > max || (required && !result)) {
    throw new Error("Invalid text length.");
  }

  return result || null;
}

function integer(value, min, max, nullable = false) {
  if ((value == null || value === "") && nullable) {
    return null;
  }

  if (
    !["number", "string"].includes(typeof value) ||
    String(value).trim() === ""
  ) {
    throw new Error("Invalid number.");
  }

  const result = Number(value);

  if (!Number.isInteger(result) || result < min || result > max) {
    throw new Error("Invalid numeric value.");
  }

  return result;
}

function money(value) {
  if (value == null || value === "") return null;

  if (!["number", "string"].includes(typeof value)) {
    throw new Error("Invalid price.");
  }

  const result = String(value).trim();

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(result)) {
    throw new Error("Invalid price.");
  }

  return result;
}

function boolean(value, fallback) {
  if (value === undefined) return fallback;

  if (typeof value !== "boolean") {
    throw new Error("Invalid boolean value.");
  }

  return value;
}

function validate(body) {
  const name = text(body.name, 150, true);

  if (!UUID.test(body.venue_id || "")) {
    throw new Error("Select a valid venue.");
  }

  const category = body.category || "dining";

  if (!categories.includes(category)) {
    throw new Error("Invalid experience category.");
  }

  const pricingType = body.pricing_type || "per_person";

  if (!["per_person", "per_booking", "on_request"].includes(pricingType)) {
    throw new Error("Invalid pricing type.");
  }

  const paymentRequired = boolean(body.payment_required, true);

  const paymentType = paymentRequired ? body.payment_type || "deposit" : "none";

  if (paymentRequired && !["deposit", "full"].includes(paymentType)) {
    throw new Error("Invalid payment type.");
  }

  const depositType =
    paymentType === "deposit"
      ? body.deposit_type || "per_person"
      : "per_person";

  if (!["per_person", "per_booking", "percentage"].includes(depositType)) {
    throw new Error("Invalid deposit type.");
  }

  let depositPercentage = null;

  if (paymentType === "deposit" && depositType === "percentage") {
    const value = money(body.deposit_percentage);

    if (value == null || Number(value) <= 0 || Number(value) > 100) {
      throw new Error("Deposit percentage must be between 0.01 and 100.");
    }

    depositPercentage = Number(value);
  }

  const minGuests = integer(body.min_guests ?? 1, 1, 10000);

  const maxGuests = integer(body.max_guests, minGuests, 10000, true);

  const imageUrl = text(body.image_url, 2048);

  if (imageUrl) {
    const url = new URL(imageUrl);

    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Use a valid HTTPS image URL.");
    }
  }

  return {
    venue_id: body.venue_id,
    name,
    category,
    short_description: text(body.short_description, 500),
    description: text(body.description, 10000),
    inclusions: text(body.inclusions, 5000),
    image_url: imageUrl,
    adult_price: money(body.adult_price),
    child_price: money(body.child_price),
    currency: "PHP",
    pricing_type: pricingType,
    duration_minutes: integer(body.duration_minutes, 1, 1440, true),
    min_guests: minGuests,
    max_guests: maxGuests,
    payment_required: paymentRequired,
    payment_type: paymentType,
    deposit_amount:
      paymentType === "deposit" && depositType !== "percentage"
        ? money(body.deposit_amount)
        : null,

    deposit_type: depositType,
    deposit_percentage: depositPercentage,
    terms_and_conditions: text(body.terms_and_conditions, 10000),
    cancellation_policy: text(body.cancellation_policy, 10000),
    is_featured: boolean(body.is_featured, false),
    sort_order: integer(body.sort_order ?? 0, 0, 9999),
    booking_enabled: false,
    updated_at: new Date().toISOString(),
  };
}

async function audit(req, action, id, oldValues, newValues) {
  try {
    const { error } = await supabaseAdmin.from("activity_logs").insert({
      admin_user_id: req.admin.id,
      action,
      entity_type: "dining_experience",
      entity_id: id,
      description: `${action} dining experience`,
      old_values: oldValues,
      new_values: newValues,
    });

    if (error) {
      console.error("Experience audit failed.");
    }
  } catch {
    console.error("Experience audit failed.");
  }
}

function databaseError(res, error) {
  if (error.code === "23505") {
    return res.status(409).json({
      message: "An experience with this identifier already exists.",
    });
  }

  if (error.code === "23503") {
    return res.status(409).json({
      message: "The selected venue or related record is invalid.",
    });
  }

  return res.status(500).json({
    message: "Unable to process the experience.",
  });
}

// List experiences

router.get("/", async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .select("*, dining_venues(name, slug)")
    .order("sort_order")
    .order("name");

  if (error) return databaseError(res, error);

  return res.json({ experiences: data });
});

// Get venues and available time slots

router.get("/options", async (req, res) => {
  const [venues, slots] = await Promise.all([
    supabaseAdmin
      .from("dining_venues")
      .select("id, name, slug, is_active")
      .order("name"),

    supabaseAdmin
      .from("dining_time_slots")
      .select("*")
      .order("day_of_week")
      .order("start_time"),
  ]);

  if (venues.error || slots.error) {
    return res.status(500).json({
      message: "Unable to load experience options.",
    });
  }

  return res.json({
    venues: venues.data,
    time_slots: slots.data,
    categories,
  });
});

// Get one experience and its linked schedules

router.get("/:id", async (req, res) => {
  if (!UUID.test(req.params.id)) {
    return res.status(400).json({
      message: "Invalid experience ID.",
    });
  }

  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .select(
      "*, dining_venues(name, slug), dining_experience_time_slots(time_slot_id)",
    )
    .eq("id", req.params.id)
    .maybeSingle();

  if (error) return databaseError(res, error);

  if (!data) {
    return res.status(404).json({
      message: "Experience not found.",
    });
  }

  return res.json({ experience: data });
});

// Create experience

router.post("/", requireAdminCsrf, async (req, res) => {
  let payload;

  try {
    payload = validate(req.body || {});
    payload.slug = slugify(payload.name);

    if (!payload.slug) {
      throw new Error("Invalid experience name.");
    }
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }

  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .insert({
      ...payload,
      is_active: false,
      booking_enabled: false,
    })
    .select()
    .single();

  if (error) return databaseError(res, error);

  await audit(req, "CREATE", data.id, null, data);

  return res.status(201).json({ experience: data });
});

// Update experience

router.patch("/:id", requireAdminCsrf, async (req, res) => {
  if (!UUID.test(req.params.id)) {
    return res.status(400).json({
      message: "Invalid experience ID.",
    });
  }

  const { data: existing, error: findError } = await supabaseAdmin
    .from("dining_experiences")
    .select("*")
    .eq("id", req.params.id)
    .maybeSingle();

  if (findError) return databaseError(res, findError);

  if (!existing) {
    return res.status(404).json({
      message: "Experience not found.",
    });
  }

  let payload;

  try {
    payload = validate({
      ...existing,
      ...req.body,
      venue_id: existing.venue_id,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }

  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .update(payload)
    .eq("id", existing.id)
    .select()
    .single();

  if (error) return databaseError(res, error);

  await audit(req, "UPDATE", data.id, existing, data);

  return res.json({ experience: data });
});

// Activate or deactivate experience

router.patch("/:id/status", requireAdminCsrf, async (req, res) => {
  if (!UUID.test(req.params.id) || typeof req.body?.is_active !== "boolean") {
    return res.status(400).json({
      message: "Invalid experience status.",
    });
  }

  const { data: existing, error: findError } = await supabaseAdmin
    .from("dining_experiences")
    .select("*")
    .eq("id", req.params.id)
    .maybeSingle();

  if (findError) return databaseError(res, findError);

  if (!existing) {
    return res.status(404).json({
      message: "Experience not found.",
    });
  }

  const { data, error } = await supabaseAdmin
    .from("dining_experiences")
    .update({
      is_active: req.body.is_active,
      booking_enabled: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select()
    .single();

  if (error) return databaseError(res, error);

  await audit(
    req,
    data.is_active ? "ACTIVATE" : "DEACTIVATE",
    data.id,
    existing,
    data,
  );

  return res.json({ experience: data });
});

router.put("/:id/time-slots", requireAdminCsrf, async (req, res) => {
  const { id } = req.params;
  const slotIds = req.body?.time_slot_ids;

  if (
    !UUID.test(id) ||
    !Array.isArray(slotIds) ||
    slotIds.length > 500 ||
    slotIds.some((slotId) => typeof slotId !== "string" || !UUID.test(slotId))
  ) {
    return res.status(400).json({
      message: "Invalid schedule selection.",
    });
  }

  const { data, error } = await supabaseAdmin.rpc("set_experience_time_slots", {
    p_experience_id: id,
    p_time_slot_ids: [...new Set(slotIds)],
    p_admin_id: req.admin.id,
  });

  if (error) {
    return res.status(error.code === "P0001" ? 409 : 500).json({
      message:
        error.code === "P0001" ? error.message : "Unable to update schedules.",
    });
  }

  return res.json(data);
});

export default router;
