#!/usr/bin/env bash
# End-to-end API smoke test against the live Supabase project.
# Creates a throwaway exchange, joins 3 people, adds an exclusion, draws,
# and checks that the anon key cannot read raw tables. Also covers one-time
# claim links, draw scheduling + the cron-mode draw, account + admin RPC lockdown and
# the link-preview safety checks.
set -euo pipefail
URL="${VITE_SUPABASE_URL:?}"; KEY="${VITE_SUPABASE_ANON_KEY:?}"
rpc() { curl -s "$URL/rest/v1/rpc/$1" -H "apikey: $KEY" -H "Content-Type: application/json" -d "$2"; }
fail() { echo "FAIL: $*"; exit 1; }

ORG=$(rpc create_exchange '{"p_name":"Smoke test","p_budget":"$30","p_exchange_date":"2026-12-20","p_message":null,"p_organizer_name":"Org","p_organizer_email":null,"p_takes_part":true}')
OT=$(echo "$ORG" | jq -r .token); CODE=$(echo "$ORG" | jq -r .invite_code)
[ "$OT" != null ] || fail "create: $ORG"
A=$(rpc join_exchange "{\"p_code\":\"$CODE\",\"p_name\":\"Ana\",\"p_email\":null}" | jq -r .token)
B=$(rpc join_exchange "{\"p_code\":\"$CODE\",\"p_name\":\"Ben\",\"p_email\":null}" | jq -r .token)
C=$(rpc join_exchange "{\"p_code\":\"$CODE\",\"p_name\":\"Cy\",\"p_email\":null}" | jq -r .token)
DUP=$(rpc join_exchange "{\"p_code\":\"$CODE\",\"p_name\":\"ana\",\"p_email\":null}")
echo "$DUP" | grep -q "already joined" || fail "duplicate name allowed: $DUP"

VIEW=$(rpc get_my_view "{\"p_token\":\"$OT\"}")
AID=$(echo "$VIEW" | jq -r '.participants[] | select(.name=="Ana") | .id')
BID=$(echo "$VIEW" | jq -r '.participants[] | select(.name=="Ben") | .id')
rpc add_exclusion "{\"p_token\":\"$OT\",\"p_a\":\"$AID\",\"p_b\":\"$BID\"}" >/dev/null
NOTORG=$(rpc add_exclusion "{\"p_token\":\"$A\",\"p_a\":\"$AID\",\"p_b\":\"$BID\"}")
echo "$NOTORG" | grep -q "Only the organizer" || fail "non-organizer could add exclusion: $NOTORG"

DIRECT=$(curl -s "$URL/functions/v1/draw" -H "apikey: $KEY" -H "Content-Type: application/json" -d "{\"token\":\"$A\"}")
echo "$DIRECT" | grep -q "Only the organizer" || fail "non-organizer could draw: $DIRECT"
NOSVC=$(rpc save_draw "{\"p_token\":\"$OT\",\"p_pairs\":[]}")
echo "$NOSVC" | grep -qi "permission denied\|Could not find" || fail "anon could call save_draw: $NOSVC"

DRAW=$(curl -s "$URL/functions/v1/draw" -H "apikey: $KEY" -H "Content-Type: application/json" -d "{\"token\":\"$OT\"}")
echo "$DRAW" | jq -e .ok >/dev/null || fail "draw: $DRAW"

for T in "$OT" "$A" "$B" "$C"; do
  V=$(rpc get_my_view "{\"p_token\":\"$T\"}")
  ME=$(echo "$V" | jq -r .me.name); G=$(echo "$V" | jq -r .giftee.name)
  [ "$G" != null ] && [ "$G" != "$ME" ] || fail "$ME drew $G"
  { [ "$ME" = Ana ] && [ "$G" = Ben ]; } && fail "exclusion broken"
  { [ "$ME" = Ben ] && [ "$G" = Ana ]; } && fail "exclusion broken"
  echo "$V" | jq -e '.santa | has("name") | not' >/dev/null || fail "santa identity leaked"
  [ "$(echo "$V" | jq -r .exclusions)" = null ] || [ "$T" = "$OT" ] || fail "exclusions leaked to $ME"
done

rpc send_message "{\"p_token\":\"$A\",\"p_to\":\"giftee\",\"p_body\":\"Hi from your Santa\"}" >/dev/null
GIFTEE_OF_A=$(rpc get_my_view "{\"p_token\":\"$A\"}" | jq -r .giftee.name)
for T in "$OT" "$B" "$C"; do
  V=$(rpc get_my_view "{\"p_token\":\"$T\"}")
  if [ "$(echo "$V" | jq -r .me.name)" = "$GIFTEE_OF_A" ]; then
    echo "$V" | jq -e '.santa.thread[0].body == "Hi from your Santa" and (.santa.thread[0].mine|not)' >/dev/null || fail "message not delivered"
  fi
done

# Rename after the draw: allowed for the organizer, and every match and restriction stays put
pairs() { for T in "$OT" "$A" "$B" "$C"; do rpc get_my_view "{\"p_token\":\"$T\"}" | jq -r '"\(.me.name)>\(.giftee.name)"'; done | sort | tr '\n' ' '; }
BEFORE=$(pairs | sed 's/\bAna\b/Ana Paula/g')
rpc rename_person "{\"p_token\":\"$OT\",\"p_id\":\"$AID\",\"p_name\":\"Ana Paula\"}" | jq -e '.name == "Ana Paula"' >/dev/null || fail "rename after draw"
AFTER=$(pairs)
[ "$BEFORE" = "$AFTER" ] || fail "rename changed assignments: $BEFORE vs $AFTER"
rpc get_my_view "{\"p_token\":\"$OT\"}" | jq -e --arg a "$AID" --arg b "$BID" '[.exclusions[] | select((.a_id==$a and .b_id==$b) or (.a_id==$b and .b_id==$a))] | length == 1' >/dev/null || fail "rename broke the restriction"

for T in exchanges participants assignments messages wish_items; do
  R=$(curl -s "$URL/rest/v1/$T?select=*" -H "apikey: $KEY")
  echo "$R" | grep -q '^\[{' && fail "anon can read $T: $R"
done
R=$(curl -s "$URL/rest/v1/assignments?select=*" -H "apikey: $KEY" -H "Accept-Profile: app")
echo "$R" | grep -q '^\[{' && fail "anon can read app.assignments"

# --- Organizer-added people claim a one-time link ---
X=$(rpc create_exchange '{"p_name":"Smoke claim","p_budget":null,"p_exchange_date":null,"p_message":null,"p_organizer_name":"Org","p_organizer_email":null,"p_takes_part":true,"p_occasion":"hanukkah","p_theme":"snow"}')
XT=$(echo "$X" | jq -r .token)
[ "$(rpc get_my_view "{\"p_token\":\"$XT\"}" | jq -r .exchange.theme)" = snow ] || fail "theme not stored"
P=$(rpc add_person "{\"p_token\":\"$XT\",\"p_name\":\"Dana\"}"); CC=$(echo "$P" | jq -r .claim_code)
[ "$CC" != null ] || fail "add_person: $P"
DID=$(echo "$P" | jq -r .id)
# Organizer renames before the claim; the one-time link keeps working (keyed by id)
rpc rename_person "{\"p_token\":\"$XT\",\"p_id\":\"$DID\",\"p_name\":\"Dana Rae\"}" | jq -e '.name == "Dana Rae"' >/dev/null || fail "organizer rename"
rpc get_claim "{\"p_code\":\"$CC\"}" | jq -e '.person_name == "Dana Rae"' >/dev/null || fail "get_claim after rename"
DT=$(rpc claim_spot "{\"p_code\":\"$CC\"}" | jq -r .token)
[ "$(rpc get_my_view "{\"p_token\":\"$DT\"}" | jq -r .me.name)" = "Dana Rae" ] || fail "claimed token"
# A participant can rename themselves, but nobody else
rpc rename_person "{\"p_token\":\"$DT\",\"p_id\":\"$DID\",\"p_name\":\"Dana R\"}" | jq -e '.name == "Dana R"' >/dev/null || fail "self rename"
XOID=$(rpc get_my_view "{\"p_token\":\"$XT\"}" | jq -r '.me.id')
R=$(rpc rename_person "{\"p_token\":\"$DT\",\"p_id\":\"$XOID\",\"p_name\":\"Hacked\"}")
echo "$R" | grep -q "Only the organizer" || fail "participant renamed someone else: $R"
R=$(rpc rename_person "{\"p_token\":\"$XT\",\"p_id\":\"$DID\",\"p_name\":\" org \"}")
echo "$R" | grep -q "already in" || fail "duplicate rename allowed: $R"
R=$(rpc rename_person "{\"p_token\":\"$XT\",\"p_id\":\"$AID\",\"p_name\":\"Other exchange\"}")
echo "$R" | grep -q "isn't in this exchange" || fail "renamed someone in another exchange: $R"
rpc claim_spot "{\"p_code\":\"$CC\"}" | grep -q "already" || fail "claim link reusable"
NOTORG=$(rpc add_person "{\"p_token\":\"$DT\",\"p_name\":\"Eve\"}")
echo "$NOTORG" | grep -q "Only the organizer" || fail "non-organizer could add people: $NOTORG"

# --- Scheduling: validation, then the cron path draws it ---
PAST=$(rpc set_draw_schedule "{\"p_token\":\"$XT\",\"p_draw_at\":\"2020-01-01T00:00:00Z\"}")
echo "$PAST" | grep -qi "future" || fail "past schedule accepted: $PAST"
rpc add_person "{\"p_token\":\"$XT\",\"p_name\":\"Finn\"}" >/dev/null
SOON=$(date -u -d "+75 seconds" +%Y-%m-%dT%H:%M:%SZ)
rpc set_draw_schedule "{\"p_token\":\"$XT\",\"p_draw_at\":\"$SOON\"}" >/dev/null
[ "$(rpc get_my_view "{\"p_token\":\"$XT\"}" | jq -r .exchange.draw_at)" != null ] || fail "schedule not saved"
for T in due_draws set_draw_error; do
  R=$(rpc $T '{}'); echo "$R" | grep -qi "permission denied\|Could not find" || fail "anon could call $T: $R"
done
if [ "${SMOKE_WAIT_CRON:-1}" = 1 ]; then
  for i in $(seq 1 30); do
    sleep 10
    [ "$(rpc get_my_view "{\"p_token\":\"$XT\"}" | jq -r .exchange.status)" = drawn ] && break
  done
  [ "$(rpc get_my_view "{\"p_token\":\"$XT\"}" | jq -r .giftee.name)" != null ] || fail "scheduled draw did not run"
fi

# --- Accounts were removed: their RPCs must not exist ---
R=$(rpc account_links '{}'); echo "$R" | grep -qi "Could not find\|permission denied" || fail "account_links still callable: $R"

# --- Account exchanges: signed-out callers get nothing ---
R=$(rpc my_exchanges '{}'); echo "$R" | grep -qi "permission denied\|sign in" || fail "my_exchanges open to anon: $R"

# --- Gift admin: public read, anon can't write or list, no admin-status leak ---
[ "$(rpc guide_gifts '{}' | jq -r type)" = array ] || fail "guide_gifts not readable"
[ "$(rpc admin_check '{}')" = false ] || fail "anon passes admin_check"
for F in admin_list_gifts 'admin_delete_gift {"p_id":"00000000-0000-0000-0000-000000000000"}' 'admin_save_gift {"p_id":null,"p_asin":"B0TEST0001","p_title":"x x","p_brand":null,"p_price":30,"p_category":"home","p_image_url":null}'; do
  set -- $F; R=$(rpc "$1" "${F#"$1"}"); echo "$R" | grep -qi "not allowed\|permission denied" || fail "$1 open to anon: $R"
done
R=$(curl -s "$URL/functions/v1/admin-link" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"email":"smoke@example.com"}' | jq -r .ok)
[ "$R" = true ] || fail "admin-link should answer ok for anyone (and email nobody who isn't an admin)"

# --- Link preview: real product page works, private addresses refused ---
IMG=$(curl -s "$URL/functions/v1/link-preview" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"url":"https://bellroy.com/products/tokyo-tote"}' | jq -r .image)
case "$IMG" in https://*) ;; *) fail "link-preview found no image: $IMG";; esac
for U in http://169.254.169.254/latest/meta-data/ http://localhost:5432/ https://10.0.0.1/; do
  R=$(curl -s "$URL/functions/v1/link-preview" -H "apikey: $KEY" -H "Content-Type: application/json" -d "{\"url\":\"$U\"}" | jq -r .image)
  [ "$R" = null ] || fail "link-preview fetched $U"
done
# --- Contacts + private-link delivery (dry run: example.com and 555-01xx only) ---
N=$RANDOM$RANDOM
MO=$(rpc create_exchange "{\"p_name\":\"Smoke msgs\",\"p_budget\":null,\"p_exchange_date\":null,\"p_message\":null,\"p_organizer_name\":\"Org\",\"p_organizer_email\":null,\"p_takes_part\":true,\"p_contact_kind\":\"email\",\"p_contact\":\"org$N@example.com\"}")
MT=$(echo "$MO" | jq -r .token); MC=$(echo "$MO" | jq -r .invite_code)
[ "$MT" != null ] || fail "create with contact: $MO"
BAD=$(rpc join_exchange "{\"p_code\":\"$MC\",\"p_name\":\"Bad\",\"p_contact_kind\":\"sms\",\"p_contact\":\"12345\"}")
echo "$BAD" | grep -q "phone number" || fail "bad phone accepted: $BAD"
MA=$(rpc join_exchange "{\"p_code\":\"$MC\",\"p_name\":\"Ana\",\"p_contact_kind\":\"sms\",\"p_contact\":\"+155555501$((N % 90 + 10))\"}" | jq -r .token)
MB=$(rpc join_exchange "{\"p_code\":\"$MC\",\"p_name\":\"Ben\",\"p_contact_kind\":\"email\",\"p_contact\":\"ben$N@example.com\"}" | jq -r .token)
CY=$(rpc add_person "{\"p_token\":\"$MT\",\"p_name\":\"Cy\",\"p_contact_kind\":\"email\",\"p_contact\":\"cy$N@example.com\"}" | jq -r .id)
# RLS: only the organizer (and the person themself) see contacts and delivery status
AV=$(rpc get_my_view "{\"p_token\":\"$MA\"}")
[ "$(echo "$AV" | jq -r .me.contact)" != null ] || fail "own contact hidden"
[ "$(echo "$AV" | jq '[.participants[] | select(.name!="Ana") | .contact // empty] | length')" = 0 ] || fail "non-organizer sees others' contacts"
[ "$(echo "$AV" | jq '[.participants[] | .delivery // empty] | length')" = 0 ] || fail "non-organizer sees delivery status"
for T in deliveries lost_link_requests participants; do
  R=$(curl -s "$URL/rest/v1/$T?select=*" -H "apikey: $KEY" -H "Accept-Profile: app")
  echo "$R" | grep -q '"to_contact"\|"contact"' && fail "anon read app.$T"
done
R=$(rpc claim_deliveries '{"p_limit":5}'); echo "$R" | grep -qi "permission denied\|Could not find" || fail "anon could claim deliveries: $R"
# set_contact: the organizer may fix a pending person's contact, not a joined person's
R=$(rpc set_contact "{\"p_token\":\"$MT\",\"p_id\":\"$CY\",\"p_kind\":\"email\",\"p_contact\":\"cy2-$N@example.com\"}"); [ "$(echo "$R" | jq -r .contact)" = "cy2-$N@example.com" ] || fail "organizer set pending contact: $R"
AID=$(echo "$AV" | jq -r .me.id)
R=$(rpc set_contact "{\"p_token\":\"$MT\",\"p_id\":\"$AID\",\"p_kind\":\"email\",\"p_contact\":\"evil@example.com\"}"); echo "$R" | grep -q "message" || fail "organizer redirected a joined person's link: $R"
R=$(rpc set_contact "{\"p_token\":\"$MB\",\"p_id\":\"$AID\",\"p_kind\":\"email\",\"p_contact\":\"evil@example.com\"}"); echo "$R" | grep -q "message" || fail "participant changed someone else's contact: $R"
R=$(rpc resend_links "{\"p_token\":\"$MA\"}"); echo "$R" | grep -q "Only the organizer" || fail "non-organizer resend: $R"
# The draw queues a "you've been matched" message for everyone; with no keys it's a dry run
curl -s "$URL/functions/v1/draw" -H "apikey: $KEY" -H "Content-Type: application/json" -d "{\"token\":\"$MT\"}" | jq -e .ok >/dev/null || fail "msg draw"
OV=$(rpc get_my_view "{\"p_token\":\"$MT\"}")
[ "$(echo "$OV" | jq '[.participants[] | select(.delivery.kind=="match")] | length')" = 4 ] || fail "draw did not queue 4 match messages: $(echo "$OV" | jq -c '[.participants[].delivery]')"
ST=$(curl -s "$URL/functions/v1/notify" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"status":true}')
if [ "$(echo "$ST" | jq -r .email)" = false ]; then
  [ "$(echo "$OV" | jq '[.participants[] | select(.delivery.status=="dry_run")] | length')" = 4 ] || fail "expected dry_run deliveries: $(echo "$OV" | jq -c '[.participants[].delivery]')"
fi
echo "$OV" | jq -c .participants | grep -q 'receiver\|giftee' && fail "organizer view leaks the match"
R=$(rpc resend_links "{\"p_token\":\"$MT\"}"); echo "$R" | jq -e '.queued >= 1' >/dev/null || fail "resend all: $R"
# Lost link: same answer whether or not the contact exists; 4th try in an hour is refused
K=$(rpc request_lost_links "{\"p_kind\":\"email\",\"p_contact\":\"ben$N@example.com\"}")
U=$(rpc request_lost_links "{\"p_kind\":\"email\",\"p_contact\":\"nobody$N@example.com\"}")
[ "$K" = "$U" ] && [ "$(echo "$K" | jq -r .ok)" = true ] || fail "lost-link responses differ: $K vs $U"
rpc request_lost_links "{\"p_kind\":\"email\",\"p_contact\":\"ben$N@example.com\"}" >/dev/null
rpc request_lost_links "{\"p_kind\":\"email\",\"p_contact\":\"ben$N@example.com\"}" >/dev/null
R=$(rpc request_lost_links "{\"p_kind\":\"email\",\"p_contact\":\"ben$N@example.com\"}"); echo "$R" | grep -q "Too many tries" || fail "lost-link not rate limited: $R"
echo "PASS: api smoke ($CODE)"
