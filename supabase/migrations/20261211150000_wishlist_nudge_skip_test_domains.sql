-- Wishlist nudges skip reserved test addresses (example.com/.org/.net, *.example,
-- *.test, *.invalid, *.localhost), so smoke-test and demo members are never nudged.
-- Only the nudge selection changes; the organizer's own reminders are untouched.
-- The wishlist_nudge switch is not changed here and stays as it is (off).
create function app.is_test_email(p_contact text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    lower(split_part(p_contact, '@', 2)) in ('example.com', 'example.org', 'example.net', 'example', 'test', 'invalid', 'localhost')
    or lower(split_part(p_contact, '@', 2)) ~ '\.(example|test|invalid|localhost)$'
    or lower(split_part(p_contact, '@', 2)) ~ '\.example\.(com|org|net)$',
  false);
$$;
revoke all on function app.is_test_email(text) from public, anon, authenticated;

create or replace function app.wishlist_nudge_due(p_id uuid, p_mark smallint) returns boolean
language sql stable set search_path = '' as $$
  select p_mark in (5, 7, 9) and exists(
    select 1 from app.participants p join app.exchanges e on e.id = p.exchange_id
    where p.id = p_id and p.takes_part
      and p.contact_kind = 'email' and p.contact is not null
      and not app.is_test_email(p.contact)
      and p.claim_code is null and p.token_enc is not null
      and (app.feature_on('wishlist_nudge')
           or exists(select 1 from app.wishlist_nudge_test_exchanges t where t.exchange_id = e.id))
      and not exists(select 1 from app.reminder_opt_out o where o.participant_id = p.id)
      and e.exchange_date = current_date + p_mark
      and not exists(select 1 from app.wish_items w where w.participant_id = p.id)
  );
$$;
revoke all on function app.wishlist_nudge_due(uuid, smallint) from public, anon, authenticated;
