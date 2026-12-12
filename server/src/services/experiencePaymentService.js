import {
  PublicReservationError,
} from "./publicReservationService.js";

function invalidPayment(message) {
  throw new PublicReservationError(message, 409);
}

function moneyToCents(value) {
  if (
    value == null ||
    !/^\d{1,10}(\.\d{1,2})?$/.test(String(value))
  ) {
    invalidPayment("The reservation rate is not configured correctly.");
  }

  const cents = Math.round(Number(value) * 100);

  if (!Number.isSafeInteger(cents) || cents < 0) {
    invalidPayment("Invalid reservation rate.");
  }

  return cents;
}

export function calculateExperiencePayment(
  experience,
  guestCount
) {
  if (
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 30
  ) {
    invalidPayment("Invalid guest count.");
  }

  let feeCents = 0;
  let totalCents = 0;
  let bookingTotalCents = null;
  let remainingBalanceCents = null;

  // Calculate the full booking value when a fixed price exists.
  if (
    experience.adult_price != null &&
    ["per_person", "per_booking"].includes(
      experience.pricing_type
    )
  ) {
    const priceCents = moneyToCents(
      experience.adult_price
    );

    bookingTotalCents =
      experience.pricing_type === "per_person"
        ? priceCents * guestCount
        : priceCents;

    if (
      !Number.isSafeInteger(bookingTotalCents) ||
      bookingTotalCents > 999999999999
    ) {
      invalidPayment("Invalid total booking value.");
    }
  }

  if (experience.payment_required) {
    if (experience.payment_type === "deposit") {
      switch (experience.deposit_type) {
        case "percentage": {
          if (
            bookingTotalCents == null ||
            bookingTotalCents <= 0
          ) {
            invalidPayment(
              "A confirmed booking price is required for percentage deposits."
            );
          }

          const percentage = Number(
            experience.deposit_percentage
          );

          if (
            !Number.isFinite(percentage) ||
            percentage <= 0 ||
            percentage > 100 ||
            !/^\d{1,3}(\.\d{1,2})?$/.test(
              String(experience.deposit_percentage)
            )
          ) {
            invalidPayment("Invalid deposit percentage.");
          }

          const basisPoints = Math.round(
            percentage * 100
          );

          // Exact integer calculation with centavo rounding.
          totalCents = Number(
            (
              BigInt(bookingTotalCents) *
              BigInt(basisPoints) +
              5000n
            ) / 10000n
          );

          // Percentage deposits are calculated per booking.
          feeCents = totalCents;

          break;
        }

        case "per_person":
          feeCents = moneyToCents(
            experience.deposit_amount
          );

          totalCents = feeCents * guestCount;
          break;

        case "per_booking":
          feeCents = moneyToCents(
            experience.deposit_amount
          );

          totalCents = feeCents;
          break;

        default:
          invalidPayment("Invalid deposit configuration.");
      }
    } else if (experience.payment_type === "full") {
      if (bookingTotalCents == null) {
        invalidPayment(
          "This experience requires a confirmed quotation."
        );
      }

      feeCents = moneyToCents(
        experience.adult_price
      );

      totalCents = bookingTotalCents;
    } else {
      invalidPayment("Invalid payment configuration.");
    }

    if (
      totalCents <= 0 ||
      !Number.isSafeInteger(totalCents) ||
      totalCents > 999999999999
    ) {
      invalidPayment(
        "The reservation payment is not configured correctly."
      );
    }
  }

  if (bookingTotalCents != null) {
    if (totalCents > bookingTotalCents) {
      invalidPayment(
        "The advance payment exceeds the total booking value."
      );
    }

    remainingBalanceCents =
      bookingTotalCents - totalCents;
  }

  return {
    feeCents,
    totalCents,
    bookingTotalCents,
    remainingBalanceCents,
  };
}