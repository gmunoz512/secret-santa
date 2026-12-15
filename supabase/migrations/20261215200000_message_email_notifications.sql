-- Email the recipient when a private (anonymous) message arrives.
-- The queued delivery carries only the recipient participant id, like every
-- other kind: no sender, no assignment and no message body can reach the
-- email (see supabase/functions/_shared/notify.ts, kind 'message').
-- Email only (no SMS), at most one message notification per recipient per
-- hour, and still under the overall app.send_allowed cap (5 per hour).
-- Reserved test domains are skipped so smoke tests never queue real mail.

alter table app.deliveries drop constraint deliveries_kind_check;
alter table app.deliveries add constraint deliveries_kind_check
  check (kind in ('created','joined','invite','match','lost_link','rsvp_reminder','wishlist_reminder','message'));

create or replace function public.send_message(p_token text, p_to text, p_body text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me app.participants := app.me(p_token);
  v_giver uuid;
  v_recipient uuid;
  v_sender text;
begin
  if p_to = 'giftee' then
    select giver_id, receiver_id into v_giver, v_recipient
      from app.assignments where giver_id = me.id;
    v_sender := 'giver';
  elsif p_to = 'santa' then
    select giver_id, giver_id into v_giver, v_recipient
      from app.assignments where receiver_id = me.id;
    v_sender := 'receiver';
  else
    raise exception 'Unknown recipient.' using errcode = '22023';
  end if;
  if v_giver is null then
    raise exception 'Messages open once names are drawn.' using errcode = 'P0001';
  end if;
  if (select count(*) from app.messages where giver_id = v_giver and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Slow down a little, then try again.' using errcode = 'P0001';
  end if;
  insert into app.messages (giver_id, sender, body) values (v_giver, v_sender, btrim(p_body));

  -- Notify the other side by email, throttled so a back-and-forth does not
  -- spam their inbox. The delivery row names only the recipient.
  insert into app.deliveries (participant_id, exchange_id, kind, channel, to_contact)
  select p.id, p.exchange_id, 'message', 'email', p.contact
    from app.participants p
   where p.id = v_recipient
     and p.contact_kind = 'email'
     and p.contact is not null
     and p.claim_code is null
     and p.contact !~* '@(example\.(com|org|net)|[^@]+\.(test|invalid))$'
     and app.send_allowed(p.id)
     and not exists (
       select 1 from app.deliveries d
        where d.participant_id = p.id
          and d.kind = 'message'
          and d.created_at > now() - interval '1 hour'
     );
end;
$$;
