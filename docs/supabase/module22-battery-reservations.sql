-- Module 22: Battery reservations and waitlist.
-- Internal/server-side usage only. Written by /api/reservations with the
-- service role; read only by protected HQ server code. Do not grant public or
-- client read access.
--
-- Run this once in the Supabase SQL editor before deploying Module 22.

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  customer_id uuid references public.customers(id) on delete set null,

  -- What they asked for
  battery text not null check (battery in ('12v', '24v', '48v')),
  kind text not null check (kind in ('reservation', 'waitlist')),
  delivery_window text,

  -- Contact details, as entered on the form
  name text not null,
  whatsapp text not null,
  phone_normalized text not null,
  parish text not null,

  -- Sizing context for the WhatsApp call
  loads text not null,
  backup_needed text not null,
  existing_inverter text not null,
  install_preference text,
  needed_by text not null,

  -- Daniel updates this after the call:
  -- new -> contacted -> confirmed -> deposit_paid -> delivered, or cancelled.
  -- Only confirmed, deposit_paid and delivered count as a taken build slot.
  status text not null default 'new'
    check (status in ('new', 'contacted', 'confirmed', 'deposit_paid', 'delivered', 'cancelled')),
  internal_note text,

  -- Campaign attribution, same shape as assessments
  source text not null default 'direct',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  landing_page text,
  referrer text
);

-- Safe to re-run: adds the install question if the table was created before it.
alter table public.reservations
add column if not exists install_preference text;

comment on table public.reservations is
  'Module 22: battery reservation requests and waitlist signups. Internal only. Not a payment record.';

comment on column public.reservations.status is
  'Internal HQ status. Only confirmed, deposit_paid and delivered reduce the public slots-left count.';

create index if not exists reservations_created_at_idx
on public.reservations (created_at desc);

create index if not exists reservations_slot_count_idx
on public.reservations (battery, kind, status);

create index if not exists reservations_customer_id_idx
on public.reservations (customer_id)
where customer_id is not null;

-- RLS on with no policies: only the service role (server-side) can read or write.
alter table public.reservations enable row level security;

revoke all on table public.reservations from anon;
revoke all on table public.reservations from authenticated;

-- Estimator answers added in Module 22 (budget question removed from the form;
-- budget is now always saved as "I'm not sure yet").
alter table public.assessments
add column if not exists parish text;

alter table public.assessments
add column if not exists install_preference text;

comment on column public.assessments.parish is
  'Module 22: parish chosen in the estimate contact step. Internal only.';

comment on column public.assessments.install_preference is
  'Module 22: who the visitor wants to install the battery. Internal only.';

