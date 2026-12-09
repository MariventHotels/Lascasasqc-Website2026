import { Router } from 'express';

import {
  supabaseAdmin,
} from '../config/supabase.js';

import {
  requireAdmin,
  requireAdminCsrf,
  requireRole,
} from '../middleware/adminAuth.js';

const router = Router();

const venueFields = `
  id,
  name,
  slug,
  description,
  image_url,
  is_active,
  sort_order,
  created_at,
  updated_at
`;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Require authentication and management permissions.
router.use(
  requireAdmin,
  requireRole('super_admin', 'admin')
);

// Generate a URL-friendly slug.
function generateSlug(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Validate venue details.
function validateVenue(body) {
  const {
    name,
    description = '',
    image_url = '',
    sort_order = 0,
  } = body ?? {};

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.trim().length > 120
  ) {
    return {
      error: 'Venue name must contain 1–120 characters.',
    };
  }

  if (
    typeof description !== 'string' ||
    description.length > 3000
  ) {
    return {
      error: 'Description must not exceed 3000 characters.',
    };
  }

  if (
    typeof image_url !== 'string' ||
    image_url.length > 2048
  ) {
    return {
      error: 'Invalid image URL.',
    };
  }

  if (image_url.trim()) {
    try {
      const url = new URL(image_url.trim());

      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password
      ) {
        return {
          error: 'Image URL must use HTTPS without credentials.',
        };
      }
    } catch {
      return {
        error: 'Please provide a valid image URL.',
      };
    }
  }

  if (
    !Number.isInteger(sort_order) ||
    sort_order < 0 ||
    sort_order > 9999
  ) {
    return {
      error: 'Sort order must be an integer from 0 to 9999.',
    };
  }

  const slug = generateSlug(name);

  if (!slug) {
    return {
      error: 'Unable to generate a valid venue identifier.',
    };
  }

  return {
    data: {
      name: name.trim(),
      slug,
      description: description.trim() || null,
      image_url: image_url.trim() || null,
      sort_order,
    },
  };
}

// Record administrative activity.
async function recordActivity(
  adminId,
  action,
  venueId,
  description,
  oldValues = null,
  newValues = null
) {
  const { error } = await supabaseAdmin
    .from('activity_logs')
    .insert({
      admin_user_id: adminId,
      action,
      entity_type: 'dining_venues',
      entity_id: venueId,
      description,
      old_values: oldValues,
      new_values: newValues,
    });

  if (error) {
    console.error(
      '[Venues] Unable to record activity.'
    );
  }
}

// GET: Retrieve all venues.
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('dining_venues')
      .select(venueFields)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      venues: data,
    });
  } catch {
    return res.status(500).json({
      message: 'Unable to retrieve dining venues.',
    });
  }
});

// POST: Create a new inactive venue.
router.post(
  '/',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const validation = validateVenue(req.body);

      if (validation.error) {
        return res.status(400).json({
          message: validation.error,
        });
      }

      const { data, error } = await supabaseAdmin
        .from('dining_venues')
        .insert({
          ...validation.data,
          is_active: false,
        })
        .select(venueFields)
        .single();

      if (error?.code === '23505') {
        return res.status(409).json({
          message: 'A venue with this identifier already exists.',
        });
      }

      if (error) {
        throw error;
      }

      await recordActivity(
        req.admin.id,
        'CREATE',
        data.id,
        `Created dining venue: ${data.name}`,
        null,
        data
      );

      return res.status(201).json({
        message: 'Dining venue created successfully.',
        venue: data,
      });
    } catch {
      return res.status(500).json({
        message: 'Unable to create dining venue.',
      });
    }
  }
);

// PATCH: Update existing venue details.
router.patch(
  '/:id',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!uuidPattern.test(id)) {
        return res.status(400).json({
          message: 'Invalid venue ID.',
        });
      }

      const validation = validateVenue(req.body);

      if (validation.error) {
        return res.status(400).json({
          message: validation.error,
        });
      }

      const { data: existing, error: findError } =
        await supabaseAdmin
          .from('dining_venues')
          .select(venueFields)
          .eq('id', id)
          .maybeSingle();

      if (findError) {
        throw findError;
      }

      if (!existing) {
        return res.status(404).json({
          message: 'Dining venue not found.',
        });
      }

      // Preserve the original slug when renaming.
      const { slug, ...details } = validation.data;

      const { data, error } = await supabaseAdmin
        .from('dining_venues')
        .update({
          ...details,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(venueFields)
        .single();

      if (error) {
        throw error;
      }

      await recordActivity(
        req.admin.id,
        'UPDATE',
        id,
        `Updated dining venue: ${data.name}`,
        existing,
        data
      );

      return res.status(200).json({
        message: 'Dining venue updated successfully.',
        venue: data,
      });
    } catch {
      return res.status(500).json({
        message: 'Unable to update dining venue.',
      });
    }
  }
);

// PATCH: Activate or deactivate a venue.
router.patch(
  '/:id/status',
  requireAdminCsrf,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { is_active } = req.body ?? {};

      if (!uuidPattern.test(id)) {
        return res.status(400).json({
          message: 'Invalid venue ID.',
        });
      }

      if (typeof is_active !== 'boolean') {
        return res.status(400).json({
          message: 'A valid venue status is required.',
        });
      }

      const { data: existing, error: findError } =
        await supabaseAdmin
          .from('dining_venues')
          .select(venueFields)
          .eq('id', id)
          .maybeSingle();

      if (findError) {
        throw findError;
      }

      if (!existing) {
        return res.status(404).json({
          message: 'Dining venue not found.',
        });
      }

      if (existing.is_active === is_active) {
        return res.status(200).json({
          message: 'Venue status is unchanged.',
          venue: existing,
        });
      }

      const { data, error } = await supabaseAdmin
        .from('dining_venues')
        .update({
          is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(venueFields)
        .single();

      if (error) {
        throw error;
      }

      await recordActivity(
        req.admin.id,
        is_active ? 'ACTIVATE' : 'DEACTIVATE',
        id,
        `${is_active ? 'Activated' : 'Deactivated'} dining venue: ${data.name}`,
        existing,
        data
      );

      return res.status(200).json({
        message: is_active
          ? 'Dining venue activated successfully.'
          : 'Dining venue deactivated successfully.',
        venue: data,
      });
    } catch {
      return res.status(500).json({
        message: 'Unable to update venue status.',
      });
    }
  }
);

export default router;