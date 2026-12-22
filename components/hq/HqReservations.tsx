import type { HqReservationRow } from "@/lib/hq/getHqReservations";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Jamaica",
  }).format(new Date(value));
}

function formatWhatsApp(value: string) {
  const digits = value.replace(/\D/g, "");
  const local =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  return local.length === 10
    ? `+1 (${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
    : value;
}

function formatLabel(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold text-secondary">
      <span className="text-accent">{label}</span>
      <span className="min-w-0 break-words text-foreground">{value}</span>
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 rounded-card border border-border/70 bg-background/55 p-3">
      <dt className="text-[0.68rem] font-semibold uppercase leading-4 text-secondary">
        {label}
      </dt>
      <dd className="break-words text-sm leading-6 text-muted">{value}</dd>
    </div>
  );
}

export function HqReservations({
  reservations,
}: {
  reservations: HqReservationRow[] | null;
}) {
  return (
    <section
      aria-labelledby="reservations-heading"
      className="grid gap-4 rounded-card border border-border bg-surface/90 p-5 shadow-card sm:p-6"
    >
      <div className="grid gap-1">
        <h2
          className="text-xl font-semibold text-foreground"
          id="reservations-heading"
        >
          Reservations and waitlist
        </h2>
        <p className="text-sm leading-6 text-secondary">
          Call new requests on WhatsApp within 48 hours. Change the status in
          Supabase after the call. Only Confirmed, Deposit Paid and Delivered
          reduce the public slot count.
        </p>
      </div>

      {reservations === null ? (
        <p className="text-sm leading-6 text-muted">
          Reservations are unavailable. Check that the Module 22 SQL has been
          run in Supabase.
        </p>
      ) : reservations.length === 0 ? (
        <p className="text-sm leading-6 text-muted">No reservations yet.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {reservations.map((reservation) => (
            <article
              className="grid gap-3 rounded-card border border-border bg-background/40 p-4"
              key={reservation.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-semibold leading-tight text-foreground">
                    {reservation.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-muted">
                    {formatWhatsApp(reservation.whatsapp)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-background">
                  {formatLabel(reservation.status)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Pill label="Battery" value={reservation.battery.toUpperCase()} />
                <Pill label="Type" value={formatLabel(reservation.kind)} />
                <Pill label="Parish" value={reservation.parish} />
                <Pill
                  label="Source"
                  value={reservation.utm_source || reservation.source || "direct"}
                />
              </div>

              <dl className="grid gap-2 sm:grid-cols-2">
                <Detail label="Wants to run" value={reservation.loads} />
                <Detail label="Backup needed" value={reservation.backup_needed} />
                <Detail label="Inverter now" value={reservation.existing_inverter} />
                <Detail
                  label="Installation"
                  value={reservation.install_preference ?? "Not asked"}
                />
                <Detail label="Needs it" value={reservation.needed_by} />
                <Detail
                  label="Delivery window"
                  value={reservation.delivery_window ?? "Not chosen"}
                />
                <Detail label="Received" value={formatDate(reservation.created_at)} />
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
