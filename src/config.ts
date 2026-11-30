// Public, browser-safe values. The publishable key only allows calling the
// token-checked RPC functions; all tables are private (see CONTRACT.md).
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? "https://gqpglwvsmyevtdnsvtwi.supabase.co";
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? "sb_publishable_sT78yM15O2onT6uJ0Ow_TA_hCullxy_";
