import "server-only";

import { getSafeHqUrl } from "@/lib/alerts/leadAlert";
import type {
  ReservationBatteryId,
  ReservationKind,
} from "@/lib/reservations/config";

const MAX_ALERT_FIELD_LENGTH = 80;

export type NewReservationAlertContext = {
  battery: ReservationBatteryId;
  deliveryWindow: string | null;
  kind: ReservationKind;
  source: string;
};

function cleanSource(value: string) {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, MAX_ALERT_FIELD_LENGTH);

  return cleaned || "direct";
}

// Privacy-safe: no name, phone number, parish or free-text answers.
export function buildNewReservationAlert(context: NewReservationAlertContext) {
  const hqUrl = getSafeHqUrl();
  const batteryLabel = context.battery.toUpperCase();
  const firstLine =
    context.kind === "reservation"
      ? `${batteryLabel} reservation request | Window: ${
          context.deliveryWindow ?? "Not chosen"
        }`
      : `${batteryLabel} waitlist signup`;

  return {
    clickUrl: hqUrl,
    message: [
      `${firstLine} | Source: ${cleanSource(context.source)}`,
      "Call them on WhatsApp within 48 hours.",
      hqUrl ? `Open HQ to review: ${hqUrl}` : "Open HQ to review.",
    ].join("\n"),
    title:
      context.kind === "reservation"
        ? "New Lumosyn reservation"
        : "New Lumosyn waitlist signup",
  };
}
