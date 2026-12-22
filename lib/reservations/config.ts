// Module 22: Battery reservations.
// Shared, non-secret product and form options for the /reserve page and the
// /api/reservations route. Edit this file to change prices, delivery windows,
// slot count, or which batteries are open for reservation.

export type ReservationBatteryId = "24v" | "12v" | "48v";

export type ReservationKind = "reservation" | "waitlist";

export type ReservationBatteryConfig = {
  id: ReservationBatteryId;
  name: string;
  status: "open" | "coming_soon";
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
    summary:
      "Built and tested in Jamaica to keep the essentials on when the power goes.",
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

export const RESERVATION_BACKUP_OPTIONS = [
  "A few hours",
  "1 night",
  "2 nights",
  "3 nights or more",
  "Not sure",
] as const;

export const RESERVATION_INVERTER_OPTIONS = [
  "No inverter yet",
  "Yes, 12V",
  "Yes, 24V",
  "Yes, 48V",
  "Yes, not sure of the voltage",
] as const;

export const RESERVATION_TIMING_OPTIONS = [
  "As soon as possible",
  "Within 3 months",
  "Within 6 months",
  "Just planning",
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
