-- =====================================================================
-- BATOME-GROUND : schéma de la base de données (Supabase / PostgreSQL)
-- À exécuter UNE FOIS dans Supabase > SQL Editor.
-- =====================================================================

create extension if not exists btree_gist;   -- nécessaire pour la contrainte anti double réservation

-- ---------------------------------------------------------------------
-- Utilitaire : met à jour updated_at automatiquement
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Utilitaire : l'utilisateur connecté est-il l'administrateur ?
-- (le rôle est stocké dans app_metadata, que l'utilisateur ne peut PAS modifier)
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

-- ---------------------------------------------------------------------
-- TABLE settings : une seule ligne (id = 1)
-- Les heures sont des "time". closing_time = 00:00 signifie minuit (24h).
-- opening_days : 0 = dimanche, 1 = lundi, ... 6 = samedi.
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  id                   int primary key default 1 check (id = 1),
  daytime_price        int  not null default 10000 check (daytime_price >= 0),
  evening_price        int  not null default 15000 check (evening_price >= 0),
  evening_start_hour   int  not null default 18 check (evening_start_hour between 0 and 24),
  opening_time         time not null default '08:00',
  closing_time         time not null default '00:00',
  whatsapp_number      text not null default '+22893731514',
  opening_days         int[] not null default '{2,3,4,5,6,0}',
  daily_request_limit  int  not null default 3 check (daily_request_limit >= 1),
  pending_alert_hours  int  not null default 24 check (pending_alert_hours >= 1),
  address              text not null default '',
  updated_at           timestamptz not null default now()
);
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- TABLE bookings
-- "hours" est une colonne calculée : la plage d'heures occupées (ex. 14h-16h => [14,16)).
-- Minuit est converti en 24 pour que la comparaison fonctionne.
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id              uuid primary key default gen_random_uuid(),
  customer_name   text not null check (char_length(customer_name) between 2 and 100),
  customer_phone  text not null check (customer_phone ~ '^\+228[0-9]{8}$'),
  booking_date    date not null,
  start_time      time not null,
  end_time        time not null,
  duration        int  not null check (duration between 1 and 16),
  total_price     int  not null check (total_price >= 0),
  status          text not null default 'PENDING'
                  check (status in ('PENDING','CONFIRMED','REJECTED','CANCELLED')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  hours           int4range generated always as (
                    int4range(
                      date_part('hour', start_time)::int,
                      case when end_time = time '00:00' then 24
                           else date_part('hour', end_time)::int end
                    )
                  ) stored,
  constraint bookings_range_valid check (not isempty(hours)),
  -- LA règle d'or : deux demandes PENDING/CONFIRMED ne peuvent pas se chevaucher.
  constraint bookings_no_overlap
    exclude using gist (booking_date with =, hours with &&)
    where (status in ('PENDING','CONFIRMED'))
);
create index if not exists bookings_date_idx    on public.bookings (booking_date, status);
create index if not exists bookings_phone_idx   on public.bookings (customer_phone, created_at);
create index if not exists bookings_created_idx on public.bookings (created_at desc);
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- TABLE blocked_slots : créneaux bloqués à la main par l'admin
-- ---------------------------------------------------------------------
create table if not exists public.blocked_slots (
  id            uuid primary key default gen_random_uuid(),
  booking_date  date not null,
  start_time    time not null,
  end_time      time not null,
  reason        text,
  created_at    timestamptz not null default now(),
  hours         int4range generated always as (
                  int4range(
                    date_part('hour', start_time)::int,
                    case when end_time = time '00:00' then 24
                         else date_part('hour', end_time)::int end
                  )
                ) stored,
  constraint blocked_range_valid check (not isempty(hours))
);
create index if not exists blocked_date_idx on public.blocked_slots (booking_date);

-- ---------------------------------------------------------------------
-- TABLE regulations
-- ---------------------------------------------------------------------
create table if not exists public.regulations (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  content     text not null,
  sort_order  int  not null default 0,
  updated_at  timestamptz not null default now()
);
create trigger regulations_updated_at before update on public.regulations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- TABLE booking_status_history : trace de chaque changement de statut
-- ---------------------------------------------------------------------
create table if not exists public.booking_status_history (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings(id) on delete cascade,
  old_status  text,
  new_status  text not null,
  changed_by  uuid,                       -- null = le client (création de la demande)
  changed_at  timestamptz not null default now()
);
create index if not exists history_booking_idx on public.booking_status_history (booking_id, changed_at);

create or replace function public.log_booking_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.booking_status_history (booking_id, old_status, new_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end $$;

create trigger bookings_log_status after insert or update on public.bookings
  for each row execute function public.log_booking_status();

-- =====================================================================
-- FONCTIONS MÉTIER (toute la logique sensible est ici, côté serveur)
-- =====================================================================

-- Prix d'une plage d'heures [p_start, p_end), heure par heure.
create or replace function public.compute_price(p_start int, p_end int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when h >= s.evening_start_hour then s.evening_price
                           else s.daytime_price end), 0)::int
  from public.settings s, generate_series(p_start, p_end - 1) as h
  where s.id = 1;
$$;

-- Disponibilité publique d'un jour : seulement heure + statut (aucune donnée perso).
create or replace function public.get_day_availability(p_date date)
returns table (slot_hour int, slot_status text)
language plpgsql stable security definer set search_path = public as $$
declare
  s      public.settings;
  v_open int;
  v_close int;
  v_now  timestamp := timezone('Africa/Lome', now());
begin
  select * into s from public.settings where id = 1;
  v_open  := date_part('hour', s.opening_time)::int;
  v_close := case when s.closing_time = time '00:00' then 24
                  else date_part('hour', s.closing_time)::int end;

  if not (extract(dow from p_date)::int = any (s.opening_days)) then
    return;   -- jour fermé : aucun créneau
  end if;

  return query
  select h,
    case
      when p_date < v_now::date
        or (p_date = v_now::date and h <= date_part('hour', v_now)::int) then 'PAST'
      when exists (select 1 from public.blocked_slots b
                   where b.booking_date = p_date and b.hours @> h) then 'BLOCKED'
      when exists (select 1 from public.bookings k
                   where k.booking_date = p_date and k.status = 'CONFIRMED' and k.hours @> h) then 'CONFIRMED'
      when exists (select 1 from public.bookings k
                   where k.booking_date = p_date and k.status = 'PENDING' and k.hours @> h) then 'PENDING'
      else 'AVAILABLE'
    end
  from generate_series(v_open, v_close - 1) as h;
end $$;

-- Création d'une demande : TOUTES les vérifications + le calcul du prix sont faits ici.
-- Les messages d'erreur sont des codes (INVALID_PHONE, SLOT_TAKEN...) traduits par l'application.
create or replace function public.create_booking(
  p_name text, p_phone text, p_date date, p_start int, p_hours int
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  s       public.settings;
  v_open  int;
  v_close int;
  v_end   int;
  v_now   timestamp := timezone('Africa/Lome', now());
  v_row   public.bookings;
begin
  select * into s from public.settings where id = 1;
  v_open  := date_part('hour', s.opening_time)::int;
  v_close := case when s.closing_time = time '00:00' then 24
                  else date_part('hour', s.closing_time)::int end;

  if p_name is null or char_length(trim(p_name)) < 2 or char_length(p_name) > 100 then
    raise exception 'INVALID_NAME';
  end if;
  if p_phone is null or p_phone !~ '^\+228[0-9]{8}$' then
    raise exception 'INVALID_PHONE';
  end if;
  if p_date is null then raise exception 'INVALID_DATE'; end if;
  if p_start is null or p_hours is null or p_hours < 1 then
    raise exception 'INVALID_DURATION';
  end if;

  v_end := p_start + p_hours;

  if not (extract(dow from p_date)::int = any (s.opening_days)) then
    raise exception 'CLOSED_DAY';
  end if;
  if p_start < v_open or v_end > v_close then
    raise exception 'OUT_OF_HOURS';     -- hors horaires OU dépasse minuit
  end if;
  if p_date < v_now::date
     or (p_date = v_now::date and p_start <= date_part('hour', v_now)::int) then
    raise exception 'PAST_SLOT';
  end if;

  -- Verrou : une seule création/blocage à la fois pour une même date.
  perform pg_advisory_xact_lock(hashtext('booking:' || p_date::text));

  if (select count(*) from public.bookings
      where customer_phone = p_phone
        and timezone('Africa/Lome', created_at)::date = v_now::date) >= s.daily_request_limit then
    raise exception 'DAILY_LIMIT';
  end if;

  if exists (select 1 from public.blocked_slots b
             where b.booking_date = p_date and b.hours && int4range(p_start, v_end)) then
    raise exception 'SLOT_TAKEN';
  end if;

  begin
    insert into public.bookings
      (customer_name, customer_phone, booking_date, start_time, end_time, duration, total_price, status)
    values
      (trim(p_name), p_phone, p_date,
       make_time(p_start % 24, 0, 0), make_time(v_end % 24, 0, 0),
       p_hours, public.compute_price(p_start, v_end), 'PENDING')
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';      -- filet de sécurité : la contrainte a refusé le chevauchement
  end;

  return v_row;
end $$;

-- Admin : changer le statut d'une réservation (transitions contrôlées).
create or replace function public.admin_update_booking_status(p_id uuid, p_status text)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_old text;
  v_row public.bookings;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  select b.status into v_old from public.bookings b where b.id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;

  if not (
       (v_old = 'PENDING'   and p_status in ('CONFIRMED','REJECTED','CANCELLED'))
    or (v_old = 'CONFIRMED' and p_status = 'CANCELLED')
  ) then
    raise exception 'BAD_TRANSITION';
  end if;

  update public.bookings set status = p_status where id = p_id returning * into v_row;
  return v_row;
end $$;

-- Admin : bloquer un créneau (refusé s'il chevauche une demande PENDING/CONFIRMED).
create or replace function public.admin_block_slot(
  p_date date, p_start int, p_end int, p_reason text
) returns public.blocked_slots
language plpgsql security definer set search_path = public as $$
declare
  s       public.settings;
  v_open  int;
  v_close int;
  v_row   public.blocked_slots;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  select * into s from public.settings where id = 1;
  v_open  := date_part('hour', s.opening_time)::int;
  v_close := case when s.closing_time = time '00:00' then 24
                  else date_part('hour', s.closing_time)::int end;

  if p_date is null or p_start is null or p_end is null or p_end <= p_start then
    raise exception 'INVALID_DURATION';
  end if;
  if p_start < v_open or p_end > v_close then raise exception 'OUT_OF_HOURS'; end if;

  perform pg_advisory_xact_lock(hashtext('booking:' || p_date::text));

  if exists (select 1 from public.bookings k
             where k.booking_date = p_date
               and k.status in ('PENDING','CONFIRMED')
               and k.hours && int4range(p_start, p_end)) then
    raise exception 'SLOT_TAKEN';
  end if;

  insert into public.blocked_slots (booking_date, start_time, end_time, reason)
  values (p_date, make_time(p_start % 24, 0, 0), make_time(p_end % 24, 0, 0), nullif(trim(p_reason), ''))
  returning * into v_row;
  return v_row;
end $$;

-- =====================================================================
-- DROITS D'EXÉCUTION DES FONCTIONS
-- =====================================================================
revoke all on function public.compute_price(int, int)                    from public, anon, authenticated;
revoke all on function public.create_booking(text, text, date, int, int) from public, anon, authenticated;
revoke all on function public.get_day_availability(date)                 from public;
revoke all on function public.admin_update_booking_status(uuid, text)    from public, anon;
revoke all on function public.admin_block_slot(date, int, int, text)     from public, anon;

grant execute on function public.get_day_availability(date)              to anon, authenticated, service_role;
grant execute on function public.create_booking(text, text, date, int, int) to service_role;
grant execute on function public.admin_update_booking_status(uuid, text) to authenticated;
grant execute on function public.admin_block_slot(date, int, int, text)  to authenticated;

-- =====================================================================
-- RLS (Row Level Security)
-- Règle : tout est fermé par défaut, on ouvre au strict nécessaire.
-- La clé "service_role" (serveur uniquement) contourne la RLS.
-- =====================================================================
alter table public.settings               enable row level security;
alter table public.bookings               enable row level security;
alter table public.blocked_slots          enable row level security;
alter table public.regulations            enable row level security;
alter table public.booking_status_history enable row level security;

-- settings : lecture publique, modification admin
create policy settings_read   on public.settings for select using (true);
create policy settings_update on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- regulations : lecture publique, écriture admin
create policy regulations_read  on public.regulations for select using (true);
create policy regulations_admin on public.regulations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- bookings : lecture admin seulement (les clients passent par les fonctions)
create policy bookings_admin_read on public.bookings for select to authenticated
  using (public.is_admin());

-- blocked_slots : admin seulement
create policy blocked_admin on public.blocked_slots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- historique : lecture admin seulement
create policy history_admin_read on public.booking_status_history for select to authenticated
  using (public.is_admin());
