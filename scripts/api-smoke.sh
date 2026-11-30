#!/usr/bin/env bash
# End-to-end API smoke test against the live Supabase project.
# Creates a throwaway exchange, joins 3 people, adds an exclusion, draws,
# and checks that the anon key cannot read raw tables.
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

for T in exchanges participants assignments messages wish_items; do
  R=$(curl -s "$URL/rest/v1/$T?select=*" -H "apikey: $KEY")
  echo "$R" | grep -q '^\[{' && fail "anon can read $T: $R"
done
R=$(curl -s "$URL/rest/v1/assignments?select=*" -H "apikey: $KEY" -H "Accept-Profile: app")
echo "$R" | grep -q '^\[{' && fail "anon can read app.assignments"
echo "PASS: api smoke ($CODE)"
