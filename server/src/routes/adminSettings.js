
import { Router } from 'express';
import { createHash } from 'node:crypto';

import { supabaseAdmin } from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from '../middleware/adminAuth.js';

const router = Router();

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const venueFields = 'id, name, slug, is_active, sort_order';

const defaultSettings = {
  booking_enabled: false,
  approval_required: true,
  payment_required: true,
  payment_type: 'deposit',
  fee_type: 'per_person',
  reservation_fee: null,
  currency: 'PHP',
  timezone: 'Asia/Manila',
  min_guests: 1,
  max_guests: null,
  advance_booking_days: null,
  minimum_notice_hours: null,
  payment_timeout_minutes: 15,
  payment_deadline_minutes: 1440,
  cancellation_policy: null,
  terms_and_conditions: null,
  terms_version: '1.0',
};

// Require management permissions.
router.use(
  requireAdmin,
  requireRole('super_admin', 'admin')
);

function validInteger(value, min, max) {
  return (
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function validOptionalInteger(value, min, max) {
  return (
    value === null ||
    validInteger(value, min, max)
  );
}

// Validate booking settings.
function validateSettings(body) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return { error: 'Invalid booking settings.' };
  }

  const {
    booking_enabled = false,
    approval_required = true,
    payment_required,
    payment_type,
    fee_type,
    reservation_fee = null,
    min_guests,
    max_guests = null,
    advance_booking_days = null,
    minimum_notice_hours = null,
    payment_timeout_minutes,
    payment_deadline_minutes,
    cancellation_policy = null,
    terms_and_conditions = null,
  } = body;

  // Public booking activation is locked
  // until the complete system is ready.
  if (booking_enabled !== false) {
    return {
      error:
        'Online booking activation is not yet available.',
    };
  }

  // Staff approval is mandatory.
  if (approval_required !== true) {
    return {
      error: 'Staff approval cannot be disabled.',
    };
  }

  if (typeof payment_required !== 'boolean') {
    return {
      error: 'Invalid payment requirement.',
    };
  }

  if (!['deposit', 'full', 'none'].includes(payment_type)) {
    return {
      error: 'Invalid payment type.',
    };
  }

  if (!['per_person', 'per_booking'].includes(fee_type)) {
    return {
      error: 'Invalid fee calculation type.',
    };
  }

  if (
    (payment_required && payment_type === 'none') ||
    (!payment_required && payment_type !== 'none')
  ) {
    return {
      error: 'Payment requirement and payment type must match.',
    };
  }

  // Validate monetary values without accepting
  // more than two decimal places.
  let normalizedFee = null;

  if (reservation_fee !== null) {
    if (
      !['string', 'number'].includes(typeof reservation_fee) ||
      !/^\d{1,10}(\.\d{1,2})?$/.test(String(reservation_fee))
    ) {
      return {
        error: 'Enter a valid reservation fee with up to two decimal places.',
      };
    }

    const [whole, fraction = ''] =
      String(reservation_fee).split('.');

    normalizedFee =
      `${BigInt(whole)}.${fraction.padEnd(2, '0')}`;
  }

  if (
    !payment_required &&
    normalizedFee !== null &&
    Number(normalizedFee) !== 0
  ) {
    return {
      error: 'Reservation fee must be zero when payment is not required.',
    };
  }

  if (!payment_required) {
    normalizedFee = '0.00';
  }

  if (
    payment_required &&
    normalizedFee !== null &&
    Number(normalizedFee) <= 0
  ) {
    return {
      error: 'A configured reservation fee must be greater than zero.',
    };
  }

  if (!validInteger(min_guests, 1, 10000)) {
    return {
      error: 'Invalid minimum number of guests.',
    };
  }

  if (!validOptionalInteger(max_guests, min_guests, 10000)) {
    return {
      error: 'Maximum guests must be at least the minimum guests.',
    };
  }

  if (!validOptionalInteger(advance_booking_days, 1, 730)) {
    return {
      error: 'Advance booking days must be between 1 and 730.',
    };
  }

  if (!validOptionalInteger(minimum_notice_hours, 0, 17520)) {
    return {
      error: 'Invalid minimum booking notice.',
    };
  }

  if (
    advance_booking_days !== null &&
    minimum_notice_hours !== null &&
    minimum_notice_hours > advance_booking_days * 24
  ) {
    return {
      error: 'Minimum notice cannot exceed the advance booking period.',
    };
  }

  if (!validInteger(payment_deadline_minutes, 15, 10080)) {
    return {
      error: 'Payment deadline must be between 15 and 10080 minutes.',
    };
  }

  if (!validInteger(payment_timeout_minutes, 1, 120)) {
    return {
      error: 'Checkout timeout must be between 1 and 120 minutes.',
    };
  }

  if (payment_timeout_minutes > payment_deadline_minutes) {
    return {
      error: 'Checkout timeout cannot exceed the payment deadline.',
    };
  }

  for (const value of [
    cancellation_policy,
    terms_and_conditions,
  ]) {
    if (
      value !== null &&
      (typeof value !== 'string' || value.length > 5000)
    ) {
      return {
        error: 'Policy text must not exceed 5000 characters per field.',
      };
    }
  }

  const cancellationPolicy =
    cancellation_policy?.trim() || null;

  const terms =
    terms_and_conditions?.trim() || null;

  // Generate a version identifier from the policy content.
  // Identical policies retain the same version.
  const termsVersion = createHash('sha256')
    .update(JSON.stringify({
      cancellation_policy: cancellationPolicy,
      terms_and_conditions: terms,
    }))
    .digest('hex');

  return {
    data: {
      booking_enabled: false,
      approval_required: true,
      payment_required,
      payment_type,
      fee_type,
      reservation_fee: normalizedFee,
      currency: 'PHP',
      timezone: 'Asia/Manila',
      min_guests,
      max_guests,
      advance_booking_days,
      minimum_notice_hours,
      payment_timeout_minutes,
      payment_deadline_minutes,
      cancellation_policy: cancellationPolicy,
      terms_and_conditions: terms,
      terms_version: termsVersion,
    },
  };
}

// Record administrative activity.
async function recordActivity(
  adminId,
  action,
  settingsId,
  description,
  oldValues,
  newValues
) {
  try {
    const { error } = await supabaseAdmin
      .from('activity_logs')
      .insert({
        admin_user_id: adminId,
        action,
        entity_type: 'dining_settings',
        entity_id: settingsId,
        description,
        old_values: oldValues,
        new_values: newValues,
      });

    if (error) {
      console.error(
        '[Settings] Unable to record activity.'
      );
    }
  } catch {
    console.error(
      '[Settings] Unable to record activity.'
    );
  }
}

// Retrieve a venue.
async function findVenue(venueId) {
  const { data, error } = await supabaseAdmin
    .from('dining_venues')
    .select(venueFields)
    .eq('id', venueId)
    .maybeSingle();

  if (error) throw error;

  return data;
}

// Retrieve saved settings.
async function findSettings(venueId) {
  const { data, error } = await supabaseAdmin
    .from('dining_settings')
    .select('*')
    .eq('venue_id', venueId)
    .maybeSingle();

  if (error) throw error;

  return data;
}

// GET: Retrieve all venues and their settings.
router.get('/', async (req, res) => {
  try {
    const { data: venues, error: venueError } =
      await supabaseAdmin
        .from('dining_venues')
        .select(venueFields)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

    if (venueError) throw venueError;

    const { data: settings, error: settingsError } =
      await supabaseAdmin
        .from('dining_settings')
        .select('*');

    if (settingsError) throw settingsError;

    const settingsMap = new Map(
      settings.map(item => [item.venue_id, item])
    );

    return res.status(200).json({
      venues: venues.map(venue => ({
        ...venue,
        is_configured: settingsMap.has(venue.id),
        settings: settingsMap.get(venue.id) ?? {
          ...defaultSettings,
          venue_id: venue.id,
        },
      })),
    });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve booking settings.',
    });
  }
});

// GET: Retrieve settings for a specific venue.
router.get('/:venueId', async (req, res) => {
  try {
    const { venueId } = req.params;

    if (!uuidPattern.test(venueId)) {
      return res.status(400).json({
        message: 'Invalid venue ID.',
      });
    }

    const venue = await findVenue(venueId);

    if (!venue) {
      return res.status(404).json({
        message: 'Dining venue not found.',
      });
    }

    const settings = await findSettings(venueId);

    return res.status(200).json({
      venue,
      is_configured: Boolean(settings),
      settings: settings ?? {
        ...defaultSettings,
        venue_id: venueId,
      },
    });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve venue settings.',
    });
  }
});

// PUT: Create or update booking settings.
router.put(
  '/:venueId',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { venueId } = req.params;

      if (!uuidPattern.test(venueId)) {
        return res.status(400).json({
          message: 'Invalid venue ID.',
        });
      }

      const validation = validateSettings(req.body);

      if (validation.error) {
        return res.status(400).json({
          message: validation.error,
        });
      }

      const venue = await findVenue(venueId);

      if (!venue) {
        return res.status(404).json({
          message: 'Dining venue not found.',
        });
      }

      const existing = await findSettings(venueId);

      const { data, error } = await supabaseAdmin
        .from('dining_settings')
        .upsert(
          {
            ...validation.data,
            venue_id: venueId,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'venue_id',
          }
        )
        .select('*')
        .single();

      if (error) throw error;

      await recordActivity(
        req.admin.id,
        existing ? 'UPDATE' : 'CREATE',
        data.id,
        `Saved booking settings for: ${venue.name}`,
        existing,
        data
      );

      return res.status(existing ? 200 : 201).json({
        message: 'Booking settings saved successfully.',
        venue,
        is_configured: true,
        settings: data,
      });
    } catch {
      return res.status(500).json({
        message: 'Unable to save booking settings.',
      });
    }
  }
);

export default router;
