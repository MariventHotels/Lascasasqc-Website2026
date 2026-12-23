const BRAND = "Las Casas Quezon City";

const DASHBOARD_URL =
  "https://www.lascasasqc.com/admin/website-inquiries";

const CATEGORY_LABELS = {
  weddings: "Weddings",
  social_events: "Social Events",
  meetings: "Meetings & Conferences",
  meetings_conferences: "Meetings & Conferences",
  meetings_and_conferences: "Meetings & Conferences",
  offers: "Offers & Promos",
  offers_promos: "Offers & Promos",
  experiences: "Experiences",
  activities: "Activities",
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

export async function sendWebsiteInquiryNotification(inquiry) {
  if (process.env.INQUIRY_EMAIL_ENABLED !== "true") {
    return { sent: false, skipped: true };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.INQUIRY_EMAIL_FROM ||
    process.env.RESERVATION_EMAIL_FROM;

  const to = process.env.INQUIRY_EMAIL_TO?.trim();

  if (!apiKey || !from || !to) {
    throw new Error("Inquiry email service is not configured.");
  }

  const categoryKey = String(inquiry.category ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  const category =
    CATEGORY_LABELS[categoryKey] || "Website Inquiry";

  const reference = escapeHtml(inquiry.reference_number);

  const html = `
    <div style="background:#f8f2e8;padding:24px 12px;
                font-family:Arial,sans-serif;color:#26392e;">
      <div style="max-width:600px;margin:auto;background:white;
                  border:1px solid #ded9cd;">
        <div style="background:#B94B18;padding:30px;
                    text-align:center;color:#fff;">
          <img
            src="https://www.lascasasqc.com/logo/juico-logo3.png"
            alt="Las Casas Filipinas de Acuzar - Quezon City"
            width="230"
            style="display:block;width:230px;max-width:100%;
                   height:auto;margin:0 auto;border:0;
                   color:#ffffff;font:18px Georgia,serif;"
          />
        </div>

        <div style="padding:32px 26px;">
          <h1 style="font:26px Georgia,serif;">
            New Website Inquiry
          </h1>

          <p>A new customer inquiry has been received.</p>

          <p><strong>Category:</strong> ${escapeHtml(category)}</p>
          <p><strong>Reference:</strong> ${reference}</p>
          <p><strong>Status:</strong> New</p>

          <p>Please sign in to review the customer details
             and respond to the inquiry.</p>

          <p style="text-align:center;margin:30px 0;">
            <a href="${DASHBOARD_URL}"
               style="display:inline-block;background:#B94B18;
                      color:white;padding:15px 24px;
                      text-decoration:none;">
              View Inquiry Dashboard
            </a>
          </p>
        </div>

        <div style="background:#f8f2e8;padding:22px;
                    text-align:center;font-size:12px;">
          <strong>${BRAND}</strong>
          <p>Automated website inquiry notification.</p>
        </div>
      </div>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key":
        `website-inquiry/${inquiry.reference_number}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `New Website Inquiry | ${category}`,
      html,
      text: [
        "New website inquiry",
        `Category: ${category}`,
        `Reference: ${inquiry.reference_number}`,
        `Dashboard: ${DASHBOARD_URL}`,
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Email service returned HTTP ${response.status}.`);
  }

  return { sent: true };
}