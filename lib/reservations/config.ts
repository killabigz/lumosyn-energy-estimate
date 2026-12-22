// Module 22: Battery reservations.
// Shared, non-secret product and form options for the /reserve page and the
// /api/reservations route. Edit this file to change prices, delivery windows,
// slot count, or which batteries are open for reservation.

export type ReservationBatteryId = "24v" | "12v" | "48v";

export type ReservationKind = "reservation" | "waitlist";

export type ReservationBatteryImage = {
  alt: string;
  height: number;
  src: string;
  width: number;
};

export type ReservationBatteryConfig = {
  id: ReservationBatteryId;
  name: string;
  status: "open" | "coming_soon";
  badge?: string;
  images?: readonly ReservationBatteryImage[];
  summary: string;
  specs: readonly string[];
  priceLabel?: string;
  paymentNote?: string;
  goodFor?: readonly string[];
  notFor?: string;
};

export const RESERVATION_TOTAL_SLOTS = 4;

export const RESERVATION_DELIVERY_WINDOWS = [
  "February – March 2027",
  "March – April 2027",
  "June – August 2027",
] as const;

export const RESERVATION_BATTERIES: readonly ReservationBatteryConfig[] = [
  {
    id: "24v",
    name: "Lumosyn 24V Home Battery",
    status: "open",
    badge: "Our standard",
    images: [
      {
        alt: "Front of the Lumosyn 24V battery with its display window and Jamaican flag",
        height: 587,
        src: "/products/lumosyn-24v-front.jpg",
        width: 1200,
      },
      {
        alt: "Top of the Lumosyn 24V battery showing its terminals and BMS ports",
        height: 586,
        src: "/products/lumosyn-24v-terminals.jpg",
        width: 1200,
      },
      {
        alt: "The 200A breaker on the side of the Lumosyn 24V battery",
        height: 1172,
        src: "/products/lumosyn-24v-breaker.jpg",
        width: 900,
      },
    ],
    summary:
      "The battery we build and test ourselves, here in Jamaica. Made to keep the essentials on when the power goes.",
    specs: [
      "LiFePO4 lithium, 25.6V",
      "300Ah rated, about 7.7 kWh",
      "Every battery tested before delivery",
      "6-year warranty (conditions apply)",
    ],
    priceLabel: "J$180,000",
    paymentNote: "Nothing to pay today. 50% deposit only when your build starts.",
    goodFor: ["Fridge", "Lights", "Fans", "TV", "Router", "Phone charging"],
    notFor: "Running an AC all night",
  },
  {
    id: "12v",
    name: "Lumosyn 12V",
    status: "coming_soon",
    summary: "A smaller starter battery for lights, fans and phones.",
    specs: ["Not built or tested yet", "Join the list to hear first"],
  },
  {
    id: "48v",
    name: "Lumosyn 48V",
    status: "coming_soon",
    summary: "A larger battery for bigger homes and heavier loads.",
    specs: ["Not built or tested yet", "Join the list to hear first"],
  },
];

export const RESERVATION_PARISHES = [
  "Kingston",
  "St. Andrew",
  "St. Catherine",
  "Clarendon",
  "Manchester",
  "St. Elizabeth",
  "Westmoreland",
  "Hanover",
  "St. James",
  "Trelawny",
  "St. Ann",
  "St. Mary",
  "Portland",
  "St. Thomas",
] as const;

// These two lists are shared with the estimator (EstimateFlow) so answers
// carry straight into a reservation without being asked again.
export const RESERVATION_BACKUP_OPTIONS = [
  "2-4 hours",
  "5-8 hours",
  "Overnight",
] as const;

export const RESERVATION_INVERTER_OPTIONS = [
  "No inverter yet",
  "Yes, 12V",
  "Yes, 24V",
  "Yes, 48V",
  "Yes, not sure of the voltage",
] as const;

export const RESERVATION_INSTALL_OPTIONS = [
  "Lumosyn installs it for me",
  "My own electrician or installer",
  "Not sure yet",
] as const;

export const RESERVATION_TIMING_OPTIONS = [
  "As soon as possible",
  "Within 3 months",
  "Within 6 months",
  "Just exploring",
] as const;

export const RESERVATION_LOADS_MAX_LENGTH = 300;
export const RESERVATION_NAME_MAX_LENGTH = 80;

export function getReservationBattery(id: string | null | undefined) {
  return RESERVATION_BATTERIES.find((battery) => battery.id === id);
}

export function isReservationBatteryId(
  value: unknown,
): value is ReservationBatteryId {
  return (
    typeof value === "string" &&
    RESERVATION_BATTERIES.some((battery) => battery.id === value)
  );
}

export function getBatteryIdForRecommendation(
  recommendationId: string | null | undefined,
): ReservationBatteryId {
  const normalizedId = recommendationId?.toLowerCase() ?? "";

  if (normalizedId.includes("12v")) {
    return "12v";
  }

  if (normalizedId.includes("48v")) {
    return "48v";
  }

  return "24v";
}
