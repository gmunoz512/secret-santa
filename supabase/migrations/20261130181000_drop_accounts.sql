-- No accounts (German, Nov 30): everything works through invite links,
-- personal links and the name saved on the device. Remove the account link
-- table and its RPCs so no private tokens are stored outside participants.
drop function if exists public.link_account(text[]);
drop function if exists public.account_links();
drop table if exists app.account_links;
