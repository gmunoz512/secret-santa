-- Conditional exchange reads. The original RPC remains the only authority for
-- membership, permissions, and visible fields. No new table access is granted.
create or replace function public.get_my_view_snapshot(p_token text, p_revision text default null)
returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  v_view jsonb;
  v_revision text;
begin
  -- Always reauthorize before considering a client-supplied revision.
  v_view := public.get_my_view(p_token);
  if v_view is null then
    return jsonb_build_object('kind', 'missing');
  end if;
  -- Include the token so even identical visible views have distinct validators.
  v_revision := encode(sha256(convert_to(jsonb_build_array(p_token, v_view)::text, 'UTF8')), 'hex');
  if p_revision = v_revision then
    return jsonb_build_object('kind', 'unchanged', 'revision', v_revision);
  end if;
  return jsonb_build_object('kind', 'full', 'revision', v_revision, 'view', v_view);
end;
$$;
revoke all on function public.get_my_view_snapshot(text,text) from public, anon, authenticated;
grant execute on function public.get_my_view_snapshot(text,text) to anon, authenticated;
