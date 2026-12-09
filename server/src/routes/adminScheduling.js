
import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from '../middleware/adminAuth.js';

const router = Router();

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

router.use(
  ['/time-slots', '/blocked-dates'],
  requireAdmin,
  requireRole('super_admin', 'admin')
);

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

function validateSlot(body) {
  const {
    venue_id,
    day_of_week,
    start_time,
    end_time,
    max_capacity,
  } = body ?? {};

  if (!uuidPattern.test(venue_id ?? '')) {
    return { error: 'Invalid dining venue.' };
  }

  if (
    !Number.isInteger(day_of_week) ||
    day_of_week < 0 ||
    day_of_week > 6
  ) {
    return { error: 'Invalid day of the week.' };
  }

  if (
    typeof start_time !== 'string' ||
    typeof end_time !== 'string' ||
    !timePattern.test(start_time) ||
    !timePattern.test(end_time) ||
    end_time <= start_time
  ) {
    return {
      error: 'End time must be later than start time.',
    };
  }

  if (
    !Number.isInteger(max_capacity) ||
    max_capacity < 1 ||
    max_capacity > 10000
  ) {
    return { error: 'Invalid guest capacity.' };
  }

  return {
    data: {
      venue_id,
      day_of_week,
      start_time,
      end_time,
      max_capacity,
    },
  };
}

function validateBlockedDate(body) {
  const {
    venue_id,
    blocked_date,
    start_time = null,
    end_time = null,
    reason = '',
  } = body ?? {};

  if (!uuidPattern.test(venue_id ?? '')) {
    return { error: 'Invalid dining venue.' };
  }

  if (!validDate(blocked_date)) {
    return { error: 'Invalid blocked date.' };
  }

  const start = start_time || null;
  const end = end_time || null;

  if (
    (start !== null || end !== null) &&
    (
      typeof start !== 'string' ||
      typeof end !== 'string' ||
      !timePattern.test(start) ||
      !timePattern.test(end) ||
      end <= start
    )
  ) {
    return {
      error: 'Provide a valid start and end time, or leave both empty.',
    };
  }

  if (
    typeof reason !== 'string' ||
    reason.length > 1000
  ) {
    return { error: 'Invalid blocking reason.' };
  }

  return {
    data: {
      venue_id,
      blocked_date,
      start_time: start,
      end_time: end,
      reason: reason.trim() || null,
    },
  };
}

async function recordActivity(
  req,
  table,
  action,
  id,
  oldValues,
  newValues
) {
  try {
    const { error } = await supabaseAdmin
      .from('activity_logs')
      .insert({
        admin_user_id: req.admin.id,
        action,
        entity_type: table,
        entity_id: id,
        description: `${action} ${table}`,
        old_values: oldValues,
        new_values: newValues,
      });

    if (error) throw error;
  } catch {
    console.error('[Scheduling] Activity logging failed.');
  }
}

async function venueExists(id) {
  const { data, error } = await supabaseAdmin
    .from('dining_venues')
    .select('id')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  return Boolean(data);
}

async function findRecord(table, id) {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

function registerRoutes({
  path,
  table,
  validate,
  order,
  defaultActive,
}) {
  // Retrieve scheduling records.
  router.get(path, async (req, res) => {
    try {
      let query = supabaseAdmin
        .from(table)
        .select('*')
        .order(order, { ascending: true })
        .order('start_time', { ascending: true });

      if (req.query.venue_id !== undefined) {
        if (!uuidPattern.test(req.query.venue_id)) {
          return res.status(400).json({
            message: 'Invalid venue ID.',
          });
        }

        query = query.eq(
          'venue_id',
          req.query.venue_id
        );
      }

      const { data, error } = await query;

      if (error) throw error;

      return res.json({ records: data });
    } catch {
      return res.status(500).json({
        message: 'Unable to retrieve scheduling records.',
      });
    }
  });

  // Create a scheduling record.
  router.post(
    path,
    requireAdminCsrf,
    async (req, res) => {
      try {
        const validation = validate(req.body);

        if (validation.error) {
          return res.status(400).json({
            message: validation.error,
          });
        }

        if (!await venueExists(validation.data.venue_id)) {
          return res.status(404).json({
            message: 'Dining venue not found.',
          });
        }

        const { data, error } = await supabaseAdmin
          .from(table)
          .insert({
            ...validation.data,
            is_active: defaultActive,
          })
          .select('*')
          .single();

        if (error?.code === '23505') {
          return res.status(409).json({
            message: 'This schedule already exists.',
          });
        }

        if (error) throw error;

        await recordActivity(
          req, table, 'CREATE', data.id, null, data
        );

        return res.status(201).json({
          message: 'Record created successfully.',
          record: data,
        });
      } catch {
        return res.status(500).json({
          message: 'Unable to create scheduling record.',
        });
      }
    }
  );

  // Update scheduling details.
  router.patch(
    `${path}/:id`,
    requireAdminCsrf,
    async (req, res) => {
      try {
        const { id } = req.params;

        if (!uuidPattern.test(id)) {
          return res.status(400).json({
            message: 'Invalid record ID.',
          });
        }

        const existing = await findRecord(table, id);

        if (!existing) {
          return res.status(404).json({
            message: 'Record not found.',
          });
        }

        const validation = validate(req.body);

        if (validation.error) {
          return res.status(400).json({
            message: validation.error,
          });
        }

        if (validation.data.venue_id !== existing.venue_id) {
          return res.status(400).json({
            message: 'The original venue cannot be changed.',
          });
        }

        const details = { ...validation.data };

        if (table === 'dining_time_slots') {
          details.updated_at = new Date().toISOString();
        }

        const { data, error } = await supabaseAdmin
          .from(table)
          .update(details)
          .eq('id', id)
          .select('*')
          .single();

        if (error?.code === '23505') {
          return res.status(409).json({
            message: 'This schedule already exists.',
          });
        }

        if (error) throw error;

        await recordActivity(
          req, table, 'UPDATE', id, existing, data
        );

        return res.json({
          message: 'Record updated successfully.',
          record: data,
        });
      } catch {
        return res.status(500).json({
          message: 'Unable to update scheduling record.',
        });
      }
    }
  );

  // Activate or deactivate a record.
  router.patch(
    `${path}/:id/status`,
    requireAdminCsrf,
    async (req, res) => {
      try {
        const { id } = req.params;
        const { is_active } = req.body ?? {};

        if (
          !uuidPattern.test(id) ||
          typeof is_active !== 'boolean'
        ) {
          return res.status(400).json({
            message: 'Invalid record status.',
          });
        }

        const existing = await findRecord(table, id);

        if (!existing) {
          return res.status(404).json({
            message: 'Record not found.',
          });
        }

        const changes = { is_active };

        if (table === 'dining_time_slots') {
          changes.updated_at = new Date().toISOString();
        }

        const { data, error } = await supabaseAdmin
          .from(table)
          .update(changes)
          .eq('id', id)
          .select('*')
          .single();

        if (error) throw error;

        await recordActivity(
          req,
          table,
          is_active ? 'ACTIVATE' : 'DEACTIVATE',
          id,
          existing,
          data
        );

        return res.json({
          message: 'Record status updated successfully.',
          record: data,
        });
      } catch {
        return res.status(500).json({
          message: 'Unable to update record status.',
        });
      }
    }
  );
}

registerRoutes({
  path: '/time-slots',
  table: 'dining_time_slots',
  validate: validateSlot,
  order: 'day_of_week',
  defaultActive: false,
});

registerRoutes({
  path: '/blocked-dates',
  table: 'dining_blocked_dates',
  validate: validateBlockedDate,
  order: 'blocked_date',
  defaultActive: true,
});

export default router;
