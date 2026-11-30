// Public, browser-safe values. The publishable key only allows calling the
// token-checked RPC functions; all tables are private (see CONTRACT.md).
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? "https://gqpglwvsmyevtdnsvtwi.supabase.co";
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? "sb_publishable_sT78yM15O2onT6uJ0Ow_TA_hCullxy_";

// Amazon Associates tracking ID (e.g. "yourname-20"). Set VITE_AMAZON_ASSOCIATE_TAG
// in Vercel (Production + Preview) and redeploy. Empty = plain Amazon links, no tag.
export const AMAZON_ASSOCIATE_TAG: string = (import.meta.env.VITE_AMAZON_ASSOCIATE_TAG ?? "").trim();
