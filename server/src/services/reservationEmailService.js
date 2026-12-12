import { Resend } from 'resend';

const BRAND = 'Las Casas Quezon City';

function escapeHtml(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[char]
  );
}

function formatMoney(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'long',
    timeZone: 'Asia/Manila',
  }).format(new Date(`${value}T12:00:00+08:00`));
}

function formatDeadline(value) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date(value));
}

function formatTime(value) {
  if (!value) return '—';

  const [hour, minute] = value.split(':').map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function detailsRow(label, value) {
  return `
    <tr>
      <td style="padding:10px 0;color:#69736c;
        border-bottom:1px solid #e4e0d5;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:10px 0;text-align:right;
        color:#26392e;font-weight:bold;
        border-bottom:1px solid #e4e0d5;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function reservationDetails(reservation) {
  return `
    <table width="100%" cellspacing="0"
      cellpadding="0" style="font-size:14px;">
      ${detailsRow(
        'Reservation Reference',
        reservation.booking_reference
      )}
      ${detailsRow(
        'Experience',
        reservation.experience_name ||
        'Dining Reservation'
      )}
      ${detailsRow(
        'Reservation Date',
        formatDate(reservation.reservation_date)
      )}
      ${detailsRow(
        'Schedule',
        `${formatTime(reservation.start_time)} – ${formatTime(reservation.end_time)}`
      )}
      ${detailsRow(
        'Number of Guests',
        reservation.guest_count
      )}
    </table>
  `;
}

function emailLayout(title, content) {
  return `
    <!DOCTYPE html>
    <html lang="en">
      <body style="margin:0;padding:24px 12px;
        background:#f8f2e8;
        font-family:Arial,sans-serif;color:#26392e;">

        <table width="100%" cellspacing="0"
          cellpadding="0">
          <tr>
            <td align="center">

              <table width="100%" cellspacing="0"
                cellpadding="0"
                style="max-width:600px;background:#ffffff;
                border:1px solid #ded9cd;">

                <tr>
                  <td style="background:#b94b18;
                    padding:35px 20px;text-align:center;">

                    <div style="font-family:Georgia,serif;
                      font-size:28px;color:#e7cb91;">
                      LAS CASAS
                    </div>

                    <div style="font-size:11px;
                      letter-spacing:5px;color:#e7cb91;
                      margin-top:8px;">
                      QUEZON CITY
                    </div>

                  </td>
                </tr>

                <tr>
                  <td style="padding:32px 26px;">

                    <h1 style="font-family:Georgia,serif;
                      font-size:27px;font-weight:normal;
                      margin:0 0 24px;">
                      ${escapeHtml(title)}
                    </h1>

                    <div style="font-size:14px;
                      line-height:1.8;">
                      ${content}
                    </div>

                  </td>
                </tr>

                <tr>
                  <td style="background:#f8f2e8;
                    padding:24px;text-align:center;
                    font-size:12px;color:#69736c;">

                    <strong>Las Casas Quezon City</strong>

                    <p>
                      Timeless heritage. Exceptional dining.
                      Unforgettable moments.
                    </p>

                    <a href="https://www.lascasasqc.com"
                      style="color:#26392e;">
                      www.lascasasqc.com
                    </a>

                    <p>
                      This is an automated reservation notification.
                    </p>

                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `;
}

async function sendEmail({
  to,
  subject,
  html,
  idempotencyKey,
}) {
  if (process.env.RESERVATION_EMAIL_ENABLED !== 'true') {
    return {
      sent: false,
      skipped: true,
      reason: 'Email delivery is disabled.',
    };
  }

  if (!to) {
    throw new Error('Customer email is missing.');
  }

  if (
  process.env.RESERVATION_EMAIL_TEST_ONLY === 'true' &&
  to.trim().toLowerCase() !==
    process.env.RESERVATION_EMAIL_TEST_RECIPIENT
      ?.trim().toLowerCase()
) {
  return {
    sent: false,
    skipped: true,
    reason: 'Recipient is outside the demo email allowlist.',
  };
}

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESERVATION_EMAIL_FROM;
  const replyTo = process.env.RESERVATION_EMAIL_REPLY_TO;

  if (!apiKey || !from) {
    throw new Error('Email service is not configured.');
  }

  const resend = new Resend(apiKey);

  const payload = {
    from,
    to: [to],
    subject,
    html,
  };

  if (replyTo) {
    payload.replyTo = replyTo;
  }

  const { data, error } = await resend.emails.send(
    payload,
    idempotencyKey ? { idempotencyKey } : undefined
  );

  if (error) {
    throw new Error(error.message || 'Email delivery failed.');
  }

  return {
    sent: true,
    emailId: data.id,
  };
}

// Reservation request received
export async function sendReservationReceivedEmail(reservation) {
  const name = escapeHtml(reservation.customer_first_name);

  return sendEmail({
    to: reservation.customer_email,
    subject: `Reservation Request Received | ${BRAND}`,
    idempotencyKey: `reservation-received/${reservation.id}`,
    html: emailLayout(
      'Reservation Request Received',
      `
        <p>Dear ${name},</p>

        <p>
          Thank you for choosing Las Casas Quezon City.
          We have received your reservation request.
        </p>

        ${reservationDetails(reservation)}

        <p style="background:#f8f2e8;padding:15px;">
          <strong>Status: Pending Staff Approval</strong>
        </p>

        <p>
          Our reservations team will review your request.
          No payment has been collected at this stage.
          Payment instructions, when required, will follow
          after approval.
        </p>

        <p>We look forward to welcoming you.</p>
      `
    ),
  });
}

// Approved reservation with payment link
export async function sendReservationApprovedEmail(
  reservation,
  paymentUrl,
  deliveryId
) {
  if (reservation.reservation_status !== 'pending_payment') {
    throw new Error('Reservation is not awaiting payment.');
  }

  if (
    !reservation.hold_expires_at ||
    Date.parse(reservation.hold_expires_at) <= Date.now()
  ) {
    throw new Error('Payment deadline has expired.');
  }

  const url = new URL(paymentUrl);
  const allowedOrigin = new URL(process.env.CLIENT_ORIGIN).origin;

  if (
    url.origin !== allowedOrigin ||
    url.pathname !== '/reservations/payment' ||
    !url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error('Invalid payment URL.');
  }

  const name = escapeHtml(reservation.customer_first_name);

  return sendEmail({
    to: reservation.customer_email,
    subject: `Reservation Approved – Payment Required | ${BRAND}`,
    idempotencyKey: deliveryId
      ? `reservation-approved/${deliveryId}`
      : undefined,
    html: emailLayout(
      'Your Reservation Has Been Approved',
      `
        <p>Dear ${name},</p>

        <p>
          We are pleased to inform you that your
          reservation has been approved by our team.
        </p>

        ${reservationDetails(reservation)}

                <table width="100%" cellspacing="0" cellpadding="0"
          style="font-size:14px;margin:20px 0;">
          ${reservation.booking_total_amount != null
            ? detailsRow(
                'Total Reservation Amount',
                formatMoney(reservation.booking_total_amount)
              )
            : ''}
          ${detailsRow(
            'Required Advance Payment',
            formatMoney(reservation.total_amount)
          )}
          ${reservation.remaining_balance != null
            ? detailsRow(
                'Balance After Advance Payment',
                formatMoney(reservation.remaining_balance)
              )
            : ''}
        </table>
<div style="background:#f8f2e8;padding:24px;
          margin:24px 0;text-align:center;">

          <div>Required Advance Payment</div>

          <div style="font-size:30px;font-weight:bold;color:#b94b18;
            margin:10px 0;">
            ${formatMoney(reservation.total_amount)}
          </div>

          <div style="font-size:12px;">
            Payment Deadline:
            ${escapeHtml(formatDeadline(
              reservation.hold_expires_at
            ))}
            (Philippine Time)
          </div>

        </div>

        <p style="text-align:center;margin:30px 0;">
          <a href="${escapeHtml(url.href)}"
            style="display:inline-block;background:#b94b18;
            color:#ffffff;padding:15px 28px;
            text-decoration:none;border-radius:5px;">
            Review Reservation &amp; Pay
          </a>
        </p>

        <p>
          Your reservation will be officially confirmed
          once the required payment has been successfully
          verified.
        </p>

        <p style="font-size:12px;color:#69736c;">
          This payment link is intended only for you.
          Please do not share it with others.
        </p>
      `
    ),
  });
}

// Declined reservation
export async function sendReservationDeclinedEmail(reservation) {
  return sendEmail({
    to: reservation.customer_email,
    subject: `Reservation Request Update | ${BRAND}`,
    idempotencyKey: `reservation-declined/${reservation.id}`,
    html: emailLayout(
      'Reservation Request Update',
      `
        <p>
          Dear ${escapeHtml(reservation.customer_first_name)},
        </p>

        <p>
          Thank you for your interest in visiting
          Las Casas Quezon City.
        </p>

        <p>
          Unfortunately, we are unable to accommodate
          your reservation request.
        </p>

        ${reservationDetails(reservation)}

        <p>
          Please contact our reservations team for
          assistance with alternative dates or experiences.
        </p>

        <p>We hope to welcome you on another occasion.</p>
      `
    ),
  });
}

// Confirmed reservation
export async function sendReservationConfirmedEmail(reservation) {
  if (
    reservation.reservation_status !== 'confirmed' ||
    !['paid', 'not_required'].includes(
      reservation.payment_status
    )
  ) {
    throw new Error('Reservation is not confirmed.');
  }

  return sendEmail({
    to: reservation.customer_email,
    subject: `Reservation Confirmed | ${BRAND}`,
    idempotencyKey: `reservation-confirmed/${reservation.id}`,
    html: emailLayout(
      'Your Reservation Is Confirmed!',
      `
        <p>
          Dear ${escapeHtml(reservation.customer_first_name)},
        </p>

        <p>
          We are delighted to confirm your upcoming visit
          to Las Casas Quezon City.
        </p>

        ${reservationDetails(reservation)}

        <p style="background:#e7eee5;padding:16px;">
          <strong>Status: Confirmed</strong>
        </p>

        <p>
          We look forward to welcoming you for a memorable
          heritage experience.
        </p>
      `
    ),
  });
}

// Controlled email configuration test
export async function sendTestEmail(to) {
  return sendEmail({
    to,
    subject: `Email Configuration Test | ${BRAND}`,
    html: emailLayout(
      'Email Configuration Successful',
      `
        <p>This is a test email from the LCQC reservation system.</p>

        <p>
          Your transactional email service is now
          successfully connected to Resend.
        </p>

        <p>No actual reservation or payment has been created.</p>
      `
    ),
  });
}