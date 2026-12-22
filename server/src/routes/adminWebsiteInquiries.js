import { Router } from 'express';

import { supabaseAdmin } from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from '../middleware/adminAuth.js';

import {
  inquirySources,
  inquiryStatuses,
  uuidPattern,
} from '../validators/websiteInquiryValidators.js';

const router = Router();

const inquiryFields = `
  id,
  reference_number,
  inquiry_type,
  full_name,
  email,
  phone,
  company_name,
  event_type,
  event_date,
  event_time,
  guest_count,
  message,
  source_page,
  status,
  created_at,
  updated_at
`;

const listFields = `
  id,
  reference_number,
  inquiry_type,
  full_name,
  event_type,
  event_date,
  guest_count,
  status,
  created_at,
  updated_at
`;

router.use(
  requireAdmin,
  requireRole('super_admin', 'admin', 'staff', 'inquiry_staff')
);

// Retrieve inquiries with pagination and filters.
router.get('/', async (req, res) => {
  try {
    const {
      status,
      inquiry_type: inquiryType,
      page = '1',
      limit = '25',
    } = req.query;

    if (
      typeof page !== 'string' ||
      typeof limit !== 'string' ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit)
    ) {
      return res.status(400).json({
        message: 'Invalid pagination options.',
      });
    }

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      pageNumber < 1 ||
      pageNumber > 10000 ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        message: 'Invalid pagination range.',
      });
    }

    if (
      status !== undefined &&
      !inquiryStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: 'Invalid inquiry status.',
      });
    }

    if (
      inquiryType !== undefined &&
      (
        typeof inquiryType !== 'string' ||
        !Object.hasOwn(inquirySources, inquiryType)
      )
    ) {
      return res.status(400).json({
        message: 'Invalid inquiry category.',
      });
    }

    const search = req.query.search;
    let searchTerm = '';

    if (search !== undefined) {
      if (typeof search !== 'string' || search.length > 100) {
        return res.status(400).json({
          message: 'Invalid search term.',
        });
      }

      searchTerm = search.trim();

      if (!/^[\p{L}\p{M}\p{N} .'\u2019-]*$/u.test(searchTerm)) {
        return res.status(400).json({
          message: 'Search using a name or reference number.',
        });
      }
    }

    const from = (pageNumber - 1) * pageSize;

    let query = supabaseAdmin
      .from('website_inquiries')
      .select(listFields, { count: 'exact' });

    if (status) {
      query = query.eq('status', status);
    }

    if (inquiryType) {
      query = query.eq('inquiry_type', inquiryType);
    }

    if (searchTerm) {
      query = query.or(
        `full_name.ilike."%${searchTerm}%",reference_number.ilike."%${searchTerm}%"`
      );
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      throw error;
    }

    return res.status(200).json({
      inquiries: data,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total: count ?? 0,
        total_pages: Math.ceil((count ?? 0) / pageSize),
      },
    });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve website inquiries.',
    });
  }
});

router.get('/statistics', async (req, res) => {
  try {
    const results = await Promise.all(
      inquiryStatuses.map((status) =>
        supabaseAdmin
          .from('website_inquiries')
          .select('id', { count: 'exact', head: true })
          .eq('status', status)
      )
    );

    if (results.some((result) =>
      result.error || result.count == null
    )) {
      throw new Error('Count failed.');
    }

    const statistics = Object.fromEntries(
      inquiryStatuses.map((status, index) => [
        status,
        results[index].count,
      ])
    );

    statistics.total = Object.values(statistics)
      .reduce((total, count) => total + count, 0);

    return res.status(200).json({ statistics });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve inquiry statistics.',
    });
  }
});

// Retrieve an individual inquiry.
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!uuidPattern.test(id)) {
      return res.status(400).json({
        message: 'Invalid inquiry ID.',
      });
    }

    const { data, error } = await supabaseAdmin
      .from('website_inquiries')
      .select(inquiryFields)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return res.status(404).json({
        message: 'Inquiry not found.',
      });
    }

    return res.status(200).json({
      inquiry: data,
    });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve inquiry details.',
    });
  }
});

// Update inquiry processing status.
router.patch(
  '/:id/status',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status, expected_updated_at } = req.body ?? {};

      if (!uuidPattern.test(id)) {
        return res.status(400).json({
          message: 'Invalid inquiry ID.',
        });
      }

      if (!inquiryStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid inquiry status.',
        });
      }

      const { data: existing, error: findError } =
        await supabaseAdmin
          .from('website_inquiries')
          .select(inquiryFields)
          .eq('id', id)
          .maybeSingle();

      if (findError) {
        throw findError;
      }

      if (!existing) {
        return res.status(404).json({
          message: 'Inquiry not found.',
        });
      }

      if (
        expected_updated_at !== undefined &&
        expected_updated_at !== existing.updated_at
      ) {
        return res.status(409).json({
          message: 'This inquiry has changed. Reload its details first.',
        });
      }

      if (existing.status === status) {
        return res.status(200).json({
          message: 'Inquiry status is unchanged.',
          inquiry: existing,
        });
      }

      const { data, error } = await supabaseAdmin
        .from('website_inquiries')
        .update({ status })
        .eq('id', id)
        .eq('updated_at', existing.updated_at)
        .select(inquiryFields)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        return res.status(409).json({
          message: 'This inquiry was updated by another staff member. Please refresh and try again.',
        });
      }

      // Record status changes without duplicating customer PII.
      const { error: auditError } = await supabaseAdmin
        .from('activity_logs')
        .insert({
          admin_user_id: req.admin.id,
          action: 'UPDATE',
          entity_type: 'website_inquiries',
          entity_id: id,
          description: `Inquiry status changed from ${existing.status} to ${status}.`,
          old_values: { status: existing.status },
          new_values: { status },
        });

      if (auditError) {
        console.error('[Website Inquiries] Activity logging failed.');
      }

      return res.status(200).json({
        message: 'Inquiry status updated successfully.',
        inquiry: data,
        audit_recorded: !auditError,
      });
    } catch {
      return res.status(500).json({
        message: 'Unable to update inquiry status.',
      });
    }
  }
);

export default router;
