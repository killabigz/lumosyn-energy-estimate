import "server-only";

import { RESERVATION_TOTAL_SLOTS } from "@/lib/reservations/config";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

// A slot only counts as taken once Daniel has confirmed it after the call.
// New requests do not reduce the public count.
export const SLOT_TAKEN_STATUSES = ["confirmed", "deposit_paid", "delivered"] as const;

export type ReservationAvailability = {
  slotsLeft: number | null;
  totalSlots: number;
};

export async function getConfirmedSlotCount(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
) {
  const { count, error } = await supabase
    .from("reservations")
    .select("id", { count: "exact", head: true })
    .eq("battery", "24v")
    .eq("kind", "reservation")
    .in("status", [...SLOT_TAKEN_STATUSES]);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

// Returns only a count, never customer details. If Supabase is unavailable the
// page still renders and simply hides the number.
export async function getReservationAvailability(): Promise<ReservationAvailability> {
  try {
    const supabase = createSupabaseServiceClient();
    const confirmedSlots = await getConfirmedSlotCount(supabase);

    return {
      slotsLeft: Math.max(0, RESERVATION_TOTAL_SLOTS - confirmedSlots),
      totalSlots: RESERVATION_TOTAL_SLOTS,
    };
  } catch {
    return {
      slotsLeft: null,
      totalSlots: RESERVATION_TOTAL_SLOTS,
    };
  }
}
