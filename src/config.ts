// Public, browser-safe values. The publishable key only allows calling the
// token-checked RPC functions; all tables are private (see CONTRACT.md).
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? "https://gqpglwvsmyevtdnsvtwi.supabase.co";
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? "sb_publishable_sT78yM15O2onT6uJ0Ow_TA_hCullxy_";

// Amazon Associates tracking ID. German's tag is the default; VITE_AMAZON_ASSOCIATE_TAG
// (set in Vercel for Production + Preview) overrides it. amazonUrl() drops a malformed tag.
export const AMAZON_ASSOCIATE_TAG: string = (import.meta.env.VITE_AMAZON_ASSOCIATE_TAG || "emeraldglass-20").trim();
