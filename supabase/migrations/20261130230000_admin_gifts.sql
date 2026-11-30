-- Admin gift adding (Nov 30 2026).
-- German adds his own Amazon gifts to the public Gift Guide from an unlinked
-- admin page. Santaclo still has no accounts for everyone else: the only
-- Supabase Auth users are admins, who sign in with an email magic link.
--
-- * app.admins holds the admin email allowlist. Its rows are added with SQL
--   by the project owner (never from the app, never in this file).
-- * app.guide_gifts holds the added gifts. Everyone can read them through
--   public.guide_gifts(); only an admin's signed-in JWT can change them,
--   checked on the server by app.is_admin().

create table app.admins (
  email text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  added_at timestamptz not null default now()
);
alter table app.admins enable row level security;
revoke all on app.admins from public, anon, authenticated;

create table app.guide_gifts (
  id uuid primary key default gen_random_uuid(),
  asin text not null unique check (asin ~ '^[A-Z0-9]{10}$'),
  title text not null check (char_length(btrim(title)) between 2 and 140),
  brand text check (brand is null or char_length(brand) <= 60),
  price numeric(9,2) not null check (price > 0 and price < 100000),
  category text not null check (category in ('trending','new','stocking','her','him','kids','home','tech','treats')),
  -- Blank = Amazon's official image for the ASIN. Otherwise a brand's https
  -- photo, or Amazon's official /images/P/{ASIN} form. Scraped /images/I/ IDs
  -- and other Amazon image hosts are refused (CONTRACT.md "Affiliate links").
  image_url text check (
    image_url is null or (
      char_length(image_url) <= 600
      and image_url ~ '^https://[^\s/]+/\S*$'
      and image_url !~* '/images/I/'
      and (image_url !~* '^https://[^/]*(amazon|media-amazon|ssl-images-amazon|images-amazon)\.'
           or image_url ~ '^https://m\.media-amazon\.com/images/P/[A-Z0-9]{10}\.[^/\s]*$')
    )
  ),
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table app.guide_gifts enable row level security;
revoke all on app.guide_gifts from public, anon, authenticated;

-- True only for a signed-in (non-anonymous) user whose verified JWT email is on the allowlist.
create or replace function app.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.role() = 'authenticated', false)
     and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (select 1 from app.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- RLS as a second lock: should the table ever be granted to API roles, reads stay
-- public and writes stay admin-only. (Today all access goes through the functions below.)
create policy guide_gifts_read on app.guide_gifts for select to anon, authenticated using (true);
create policy guide_gifts_admin_insert on app.guide_gifts for insert to authenticated with check (app.is_admin());
create policy guide_gifts_admin_update on app.guide_gifts for update to authenticated using (app.is_admin()) with check (app.is_admin());
create policy guide_gifts_admin_delete on app.guide_gifts for delete to authenticated using (app.is_admin());
create policy admins_none on app.admins for all to anon, authenticated using (false) with check (false);

-- Public: the added gifts, oldest first (the guide puts $25–50 first itself).
create or replace function public.guide_gifts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'asin', g.asin, 'title', g.title, 'brand', g.brand, 'price', g.price,
    'category', g.category, 'image_url', g.image_url) order by g.created_at, g.id), '[]'::jsonb)
  from app.guide_gifts g;
$$;

-- Is the caller an admin? Never says why not.
create or replace function public.admin_check() returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_admin();
$$;

create or replace function public.admin_list_gifts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'Not allowed.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'asin', g.asin, 'title', g.title, 'brand', g.brand, 'price', g.price,
    'category', g.category, 'image_url', g.image_url, 'updated_at', g.updated_at) order by g.created_at desc, g.id), '[]'::jsonb)
    from app.guide_gifts g);
end $$;

create or replace function public.admin_save_gift(
  p_id uuid, p_asin text, p_title text, p_brand text, p_price numeric, p_category text, p_image_url text
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r app.guide_gifts;
  v_img text := nullif(btrim(coalesce(p_image_url, '')), '');
begin
  if not app.is_admin() then raise exception 'Not allowed.' using errcode = '42501'; end if;
  if v_img ~* '/images/I/' then
    raise exception 'That image is a scraped Amazon photo ID (/images/I/...). Leave it blank to use Amazon''s official image, or paste the brand''s own photo.';
  end if;
  if p_id is null then
    insert into app.guide_gifts (asin, title, brand, price, category, image_url, created_by)
    values (upper(btrim(p_asin)), btrim(p_title), nullif(btrim(coalesce(p_brand, '')), ''), p_price, p_category, v_img,
            lower(auth.jwt() ->> 'email'))
    returning * into r;
  else
    update app.guide_gifts set asin = upper(btrim(p_asin)), title = btrim(p_title),
      brand = nullif(btrim(coalesce(p_brand, '')), ''), price = p_price, category = p_category,
      image_url = v_img, updated_at = now()
    where id = p_id returning * into r;
    if r.id is null then raise exception 'That gift is gone. Refresh the list.'; end if;
  end if;
  return jsonb_build_object('id', r.id, 'asin', r.asin, 'title', r.title, 'brand', r.brand, 'price', r.price,
    'category', r.category, 'image_url', r.image_url, 'updated_at', r.updated_at);
exception when unique_violation then
  raise exception 'You already added that ASIN. Edit the existing one instead.';
end $$;

create or replace function public.admin_delete_gift(p_id uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not app.is_admin() then raise exception 'Not allowed.' using errcode = '42501'; end if;
  delete from app.guide_gifts where id = p_id;
end $$;

-- For the admin-link edge function only: may this address get a sign-in link?
create or replace function public.admin_email_allowed(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app.admins a where a.email = lower(btrim(coalesce(p_email, ''))));
$$;

revoke all on function app.is_admin() from public, anon, authenticated;
revoke all on function public.guide_gifts(), public.admin_check(), public.admin_list_gifts(),
  public.admin_save_gift(uuid, text, text, text, numeric, text, text), public.admin_delete_gift(uuid),
  public.admin_email_allowed(text) from public, anon, authenticated;
grant execute on function public.guide_gifts(), public.admin_check() to anon, authenticated;
grant execute on function public.admin_list_gifts(), public.admin_save_gift(uuid, text, text, text, numeric, text, text),
  public.admin_delete_gift(uuid) to authenticated;
grant execute on function public.admin_email_allowed(text) to service_role;
