
import { Router } from 'express';

import { supabaseAdmin } from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from '../middleware/adminAuth.js';

import {
  uuidPattern,
  ReservationError,
  getReservationOptions,
  createManualReservation,
} from '../services/reservationService.js';

const router = Router();

router.use(
  requireAdmin,
  requireRole('super_admin', 'admin', 'staff')
);

async function recordActivity(req, action, record) {
  try {
    const { error } = await supabaseAdmin
      .from('activity_logs')
      .insert({
        admin_user_id: req.admin.id,
        action,
        entity_type: 'dining_reservations',
        entity_id: record.id,
        description:
          `${action} reservation ${record.booking_reference}`,
        new_values: {
          reservation_status: record.reservation_status,
          reservation_source: record.reservation_source,
        },
      });

    if (error) throw error;
  } catch {
    console.error('[Reservations] Activity logging failed.');
  }
}

function handleError(res, error) {
  if (error instanceof ReservationError) {
    return res.status(error.status).json({
      message: error.message,
    });
  }

  console.error('[Reservations] Request failed.');

  return res.status(500).json({
    message: 'Unable to complete reservation request.',
  });
}

// Retrieve reservation form options.
router.get('/options', async (req, res) => {
  try {
    return res.json(await getReservationOptions());
  } catch (error) {
    return handleError(res, error);
  }
});

// Retrieve reservations.
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('dining_reservations')
      .select(`
        *,
        dining_venues(name,slug)
      `)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;

    return res.json({
      reservations: data,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

// Retrieve an individual reservation.
router.get('/:id', async (req, res) => {
  try {
    if (!uuidPattern.test(req.params.id)) {
      throw new ReservationError('Invalid reservation ID.');
    }

    const { data, error } = await supabaseAdmin
      .from('dining_reservations')
      .select('*,dining_venues(name,slug)')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new ReservationError(
        'Reservation not found.', 404
      );
    }

    return res.json({ reservation: data });
  } catch (error) {
    return handleError(res, error);
  }
});

// Create a manual reservation.
router.post(
  '/',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const reservation = await createManualReservation(
        req.body,
        req.admin.id
      );

      await recordActivity(req, 'CREATE', reservation);

      return res.status(201).json({
        message: 'Reservation request created successfully.',
        reservation,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);

// Decline a pending reservation.
router.patch(
  '/:id/decline',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { reason } = req.body ?? {};

      if (!uuidPattern.test(id)) {
        throw new ReservationError('Invalid reservation ID.');
      }

      if (
        typeof reason !== 'string' ||
        !reason.trim() ||
        reason.length > 1000
      ) {
        throw new ReservationError(
          'Please provide a valid decline reason.'
        );
      }

      const now = new Date().toISOString();

      const { data, error } = await supabaseAdmin
        .from('dining_reservations')
        .update({
          reservation_status: 'declined',
          declined_by_admin_id: req.admin.id,
          declined_at: now,
          decline_reason: reason.trim(),
          updated_at: now,
        })
        .eq('id', id)
        .eq('reservation_status', 'pending_approval')
        .select('*')
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new ReservationError(
          'Reservation is no longer pending approval.',
          409
        );
      }

      await recordActivity(req, 'DECLINE', data);

      return res.json({
        message: 'Reservation declined successfully.',
        reservation: data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);


// Approve a pending reservation.
router.patch(
  '/:id/approve',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!uuidPattern.test(id)) {
        throw new ReservationError(
          'Invalid reservation ID.'
        );
      }

      const { data, error } = await supabaseAdmin.rpc(
        'approve_dining_reservation',
        {
          p_reservation_id: id,
          p_admin_id: req.admin.id,
        }
      );

      if (error) {
        if (error.code === 'P0001') {
          throw new ReservationError(
            error.message,
            409
          );
        }

        throw error;
      }

      return res.json({
        message:
          data.reservation_status === 'pending_payment'
            ? 'Reservation approved. Awaiting payment.'
            : 'Reservation approved and confirmed.',
        reservation: data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);

// Mark a confirmed reservation as completed.
router.patch(
  '/:id/complete',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!uuidPattern.test(id)) {
        throw new ReservationError(
          'Invalid reservation ID.'
        );
      }

      const now = new Date().toISOString();

      const { data, error } = await supabaseAdmin
        .from('dining_reservations')
        .update({
          reservation_status: 'completed',
          updated_at: now,
        })
        .eq('id', id)
        .eq('reservation_status', 'confirmed')
        .in('payment_status', ['paid', 'not_required'])
        .select('*')
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new ReservationError(
          'Only eligible confirmed reservations can be completed.',
          409
        );
      }

      await recordActivity(req, 'COMPLETE', data);

      return res.json({
        message: 'Reservation marked as completed.',
        reservation: data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);

export default router;

