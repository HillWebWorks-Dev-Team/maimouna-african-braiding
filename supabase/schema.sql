-- Run in Supabase SQL Editor (Database → SQL).
-- Bookings: public insert from anon key only; no public read of other clients' rows.

create extension if not exists "pgcrypto";

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null,
  phone text not null,
  email text not null,
  style_id text not null,
  style_name text,
  hair_length text not null,
  hair_option text not null,
  prewash text not null,
  appointment_date date not null,
  appointment_slot text not null,
  notes text,
  promo_code text,
  estimated_total numeric(10, 2) not null,
  deposit_amount numeric(10, 2) not null,
  photo_hair_path text,
  photo_ref_path text,
  google_calendar_id text,
  source text not null default 'website'
);

alter table public.bookings enable row level security;

drop policy if exists "Allow anon insert on bookings" on public.bookings;
create policy "Allow anon insert on bookings"
  on public.bookings
  for insert
  to anon
  with check (true);

-- Admin dashboard reads booking stats client-side. This keeps setup simple, but it means
-- anyone with your anon key can read bookings. For production, replace with authenticated
-- admin users or an Edge Function that enforces server-side auth.
drop policy if exists "Allow anon read bookings for dashboard" on public.bookings;
create policy "Allow anon read bookings for dashboard"
  on public.bookings
  for select
  to anon
  using (true);

-- Storage: booking photos (site uploads to {booking-uuid}/… — see js/booking.js).
-- Run after the table exists. Bucket stays private; staff view files in Dashboard → Storage.

insert into storage.buckets (id, name, public)
values ('booking-photos', 'booking-photos', false)
on conflict (id) do nothing;

drop policy if exists "anon insert booking photos" on storage.objects;
create policy "anon insert booking photos"
  on storage.objects
  for insert
  to anon
  with check (
    bucket_id = 'booking-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{8}-[0-9a-fA-F-]{4}-[1-8][0-9a-fA-F-]{3}-[89ab][0-9a-fA-F-]{3}-[0-9a-fA-F-]{12}$'
  );

-- Optional: allow anon to replace same path if user retries (otherwise omit).
-- drop policy if exists "anon update own booking photos" on storage.objects;
-- create policy "anon update own booking photos"
--   on storage.objects for update to anon using (bucket_id = 'booking-photos');
