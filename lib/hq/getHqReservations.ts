import "server-only";

import { createSupabaseServiceClient } from "@/lib/supabase/server";

// Module 22: protected HQ read of reservation requests. Server-only; never
// call from client components or public routes.

const LATEST_RESERVATIONS_LIMIT = 50;

export type HqReservationRow = {
  backup_needed: string;
  battery: string;
  created_at: string;
  delivery_window: string | null;
  existing_inverter: string;
  install_preference: string | null;
  id: string;
  kind: string;
  loads: string;
  name: string;
  needed_by: string;
  parish: string;
  source: string;
  status: string;
  utm_source: string | null;
  whatsapp: string;
};

export async function getHqReservations(): Promise<HqReservationRow[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(
      "id, created_at, battery, kind, delivery_window, name, whatsapp, parish, loads, backup_needed, existing_inverter, install_preference, needed_by, status, source, utm_source",
    )
    .order("created_at", { ascending: false })
    .limit(LATEST_RESERVATIONS_LIMIT)
    .returns<HqReservationRow[]>();

  if (error) {
    throw new Error("Unable to load Lumosyn HQ reservations.");
  }

  return data ?? [];
}
