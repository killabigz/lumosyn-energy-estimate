import { NextResponse } from "next/server";
import { sendInternalAlert } from "@/lib/alerts/client";
import { buildNewReservationAlert } from "@/lib/alerts/reservationAlert";
import { parseTrackingPayload, type TrackingContext } from "@/lib/analytics/utm";
import { normalizePhoneDigits } from "@/lib/customerIdentity/phone";
import { getConfirmedSlotCount } from "@/lib/reservations/availability";
import {
  RESERVATION_BACKUP_OPTIONS,
  RESERVATION_DELIVERY_WINDOWS,
  RESERVATION_INSTALL_OPTIONS,
  RESERVATION_INVERTER_OPTIONS,
  RESERVATION_LOADS_MAX_LENGTH,
  RESERVATION_NAME_MAX_LENGTH,
  RESERVATION_PARISHES,
  RESERVATION_TIMING_OPTIONS,
  RESERVATION_TOTAL_SLOTS,
  getReservationBattery,
  isReservationBatteryId,
  type ReservationBatteryId,
  type ReservationKind,
} from "@/lib/reservations/config";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

// Module 22: write-only reservation route. It never returns customer or
// reservation records. Reads of reservations happen only in protected HQ.

const GENERIC_ERROR = "Unable to save your reservation right now.";
const JAMAICAN_WHATSAPP_PATTERN = /^876\d{7}$/;

type ReservationPayload = {
  battery: ReservationBatteryId;
  backup_needed: string;
  delivery_window: string | null;
  existing_inverter: string;
  install_preference: string;
  loads: string;
  name: string;
  needed_by: string;
  parish: string;
  phone_normalized: string;
  whatsapp: string;
} & TrackingContext;

type CustomerIdRecord = {
  id: string;
};

function jsonFailure(status: number) {
  return NextResponse.json({ ok: false, error: GENERIC_ERROR }, { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return undefined;
  }

  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

  return cleaned || undefined;
}

function pickOption<T extends string>(value: unknown, options: readonly T[]) {
  return typeof value === "string" && options.includes(value as T)
    ? (value as T)
    : undefined;
}

function normalizeJamaicanWhatsApp(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const digits = value.replace(/\D/g, "");
  const localNumber =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  return JAMAICAN_WHATSAPP_PATTERN.test(localNumber) ? localNumber : undefined;
}

function journeyStageForTiming(neededBy: string) {
  if (neededBy === "As soon as possible") {
    return "Ready";
  }

  if (neededBy === "Just exploring") {
    return "Exploring";
  }

  return "Planning";
}

function parseReservationPayload(body: unknown): ReservationPayload | undefined {
  if (!isRecord(body) || body.consent !== true) {
    return undefined;
  }

  const battery = isReservationBatteryId(body.battery) ? body.battery : undefined;
  const name = cleanText(body.name, RESERVATION_NAME_MAX_LENGTH);
  const whatsapp = normalizeJamaicanWhatsApp(body.whatsapp);
  const phoneNormalized = whatsapp ? normalizePhoneDigits(whatsapp) : null;
  const parish = pickOption(body.parish, RESERVATION_PARISHES);
  const loads = cleanText(body.loads, RESERVATION_LOADS_MAX_LENGTH);
  const backupNeeded = pickOption(body.backupNeeded, RESERVATION_BACKUP_OPTIONS);
  const existingInverter = pickOption(
    body.existingInverter,
    RESERVATION_INVERTER_OPTIONS,
  );
  const neededBy = pickOption(body.neededBy, RESERVATION_TIMING_OPTIONS);
  const installPreference = pickOption(
    body.installPreference,
    RESERVATION_INSTALL_OPTIONS,
  );
  const deliveryWindow =
    pickOption(body.deliveryWindow, RESERVATION_DELIVERY_WINDOWS) ?? null;
  const batteryConfig = getReservationBattery(battery);

  if (
    !battery ||
    !batteryConfig ||
    !name ||
    !whatsapp ||
    !phoneNormalized ||
    !parish ||
    !loads ||
    !backupNeeded ||
    !existingInverter ||
    !installPreference ||
    !neededBy
  ) {
    return undefined;
  }

  return {
    battery,
    backup_needed: backupNeeded,
    delivery_window: batteryConfig.status === "open" ? deliveryWindow : null,
    existing_inverter: existingInverter,
    install_preference: installPreference,
    loads,
    name,
    needed_by: neededBy,
    parish,
    phone_normalized: phoneNormalized,
    whatsapp,
    ...parseTrackingPayload(body),
  };
}

async function findCustomerId(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
  payload: ReservationPayload,
) {
  const byPhone = await supabase
    .from("customers")
    .select("id")
    .eq("phone_normalized", payload.phone_normalized)
    .order("created_at", { ascending: true })
    .limit(1)
    .returns<CustomerIdRecord[]>();

  if (byPhone.error) {
    throw byPhone.error;
  }

  if (byPhone.data?.[0]) {
    return byPhone.data[0].id;
  }

  const byWhatsApp = await supabase
    .from("customers")
    .select("id")
    .eq("whatsapp", payload.whatsapp)
    .maybeSingle<CustomerIdRecord>();

  if (byWhatsApp.error) {
    throw byWhatsApp.error;
  }

  return byWhatsApp.data?.id ?? null;
}

// The delivery window is asked for on the form, but a missing one is not an
// error: Daniel confirms the window on the call anyway.

// Existing customers are linked, not edited. New people get a customer row so
// HQ sees one person across estimates and reservations.
async function resolveCustomerId(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
  payload: ReservationPayload,
) {
  const existingId = await findCustomerId(supabase, payload);

  if (existingId) {
    return existingId;
  }

  const { data, error } = await supabase
    .from("customers")
    .insert({
      journey_stage: journeyStageForTiming(payload.needed_by),
      name: payload.name,
      phone_normalized: payload.phone_normalized,
      whatsapp: payload.whatsapp,
    })
    .select("id")
    .single<CustomerIdRecord>();

  if (!error && data?.id) {
    return data.id;
  }

  // A matching customer may have been created at the same moment.
  const retryId = await findCustomerId(supabase, payload);

  if (!retryId) {
    throw error ?? new Error("Customer was not available.");
  }

  return retryId;
}

async function decideKind(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
  battery: ReservationBatteryId,
): Promise<ReservationKind> {
  const batteryConfig = getReservationBattery(battery);

  if (batteryConfig?.status !== "open") {
    return "waitlist";
  }

  const confirmedSlots = await getConfirmedSlotCount(supabase);

  return confirmedSlots >= RESERVATION_TOTAL_SLOTS ? "waitlist" : "reservation";
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    // Hidden honeypot field. People never fill it in; simple bots do.
    if (isRecord(body) && typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true, kind: "reservation" });
    }

    const payload = parseReservationPayload(body);

    if (!payload) {
      return jsonFailure(400);
    }

    const supabase = createSupabaseServiceClient();
    const kind = await decideKind(supabase, payload.battery);
    const customerId = await resolveCustomerId(supabase, payload);

    const { error } = await supabase.from("reservations").insert({
      backup_needed: payload.backup_needed,
      battery: payload.battery,
      customer_id: customerId,
      delivery_window: kind === "reservation" ? payload.delivery_window : null,
      existing_inverter: payload.existing_inverter,
      install_preference: payload.install_preference,
      kind,
      landing_page: payload.landing_page,
      loads: payload.loads,
      name: payload.name,
      needed_by: payload.needed_by,
      parish: payload.parish,
      phone_normalized: payload.phone_normalized,
      referrer: payload.referrer,
      source: payload.source,
      utm_campaign: payload.utm_campaign,
      utm_content: payload.utm_content,
      utm_medium: payload.utm_medium,
      utm_source: payload.utm_source,
      utm_term: payload.utm_term,
      whatsapp: payload.whatsapp,
    });

    if (error) {
      throw error;
    }

    await sendInternalAlert(
      buildNewReservationAlert({
        battery: payload.battery,
        deliveryWindow: kind === "reservation" ? payload.delivery_window : null,
        kind,
        source: payload.source,
      }),
    ).catch(() => undefined);

    return NextResponse.json({ ok: true, kind });
  } catch (error) {
    // Code and message only: never customer details.
    console.error("[reservations] save failed", {
      code: (error as { code?: unknown } | null)?.code,
      message: (error as { message?: unknown } | null)?.message,
    });

    return jsonFailure(500);
  }
}
