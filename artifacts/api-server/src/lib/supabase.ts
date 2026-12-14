import { createClient } from "@supabase/supabase-js";

const configuredSupabaseUrl =
  process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY;

if (!configuredSupabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Supabase configuration is missing. Set SUPABASE_URL and SUPABASE_ANON_KEY (or the VITE_* equivalents) for the API server.",
  );
}

let supabaseUrl: string;
try {
  const parsed = new URL(configuredSupabaseUrl.trim());
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("unsupported protocol");
  }
  supabaseUrl = parsed.origin;
} catch {
  throw new Error(
    "Supabase URL must be a valid project URL, without /rest/v1 or /storage/v1.",
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});