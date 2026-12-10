
export async function verifyPaymentLink(token, signal) {
  const response = await fetch(
    "/api/payments/verify-link",
    {
      method: "POST",
      cache: "no-store",
      signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to verify payment link."
    );
  }

  return data;
}
