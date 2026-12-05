-- Apply after account_phone_candidate.sql. Ownership is independent of the
-- notification destination. No contact supplied by a client grants ownership.
create function public.create_account_exchange(p_name text,p_budget text,p_exchange_date date,p_message text,p_organizer_name text,p_organizer_email text,p_takes_part boolean,p_occasion text,p_theme text,p_contact_kind text,p_contact text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; v_email text;
begin
 select email into v_email from app.account_recovery_contacts();
 if v_email is null then raise exception 'Sign in with a verified email first.' using errcode='42501'; end if;
 result:=public.create_exchange(p_name,p_budget,p_exchange_date,p_message,p_organizer_name,p_organizer_email,p_takes_part,p_occasion,p_theme,p_contact_kind,p_contact);
 update app.participants set organizer_account_id=auth.uid(),account_bound=true
 where token_hash=app.hash_token(result->>'token') and is_organizer and not account_bound;
 if not found then raise exception 'Could not attach the organizer account.'; end if;
 return result;
end;
$$;
revoke all on function public.create_account_exchange(text,text,date,text,text,text,boolean,text,text,text,text) from public,anon;
grant execute on function public.create_account_exchange(text,text,date,text,text,text,boolean,text,text,text,text) to authenticated;

-- Explicitly recover a pre-existing organizer membership with its private link.
-- A bound membership cannot be transferred by a contact match or another holder.
create function public.attach_organizer_exchange(p_token text)
returns boolean language plpgsql security definer set search_path='' as $$
declare me app.participants; v_email text;
begin
 select email into v_email from app.account_recovery_contacts();
 if v_email is null then raise exception 'Sign in with a verified email first.' using errcode='42501'; end if;
 select * into me from app.participants where token_hash=app.hash_token(p_token) and is_organizer and claim_code is null for update;
 if not found then raise exception 'Open your private organizer link first.' using errcode='42501'; end if;
 if me.account_bound and me.organizer_account_id is distinct from auth.uid() then
   raise exception 'This exchange is already attached to an account.' using errcode='42501';
 end if;
 update app.participants set organizer_account_id=auth.uid(),account_bound=true where id=me.id;
 delete from app.account_hidden_exchanges where user_id=auth.uid() and exchange_id=me.exchange_id;
 return true;
end;
$$;
revoke all on function public.attach_organizer_exchange(text) from public,anon;
grant execute on function public.attach_organizer_exchange(text) to authenticated;
