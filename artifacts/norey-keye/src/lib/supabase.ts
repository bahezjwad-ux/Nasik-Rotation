import { createClient } from '@supabase/supabase-js';

const configuredSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!configuredSupabaseUrl || !supabaseAnonKey) {
  const missing = [
    !configuredSupabaseUrl && 'VITE_SUPABASE_URL',
    !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
  ].filter(Boolean);

  throw new Error(
    `Supabase configuration is missing: ${missing.join(', ')}. ` +
    'Add the exact VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables, then restart Vite.',
  );
}

let supabaseUrl: string;
try {
  const parsed = new URL(configuredSupabaseUrl.trim());
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('unsupported protocol');
  }
  // Supabase expects the project origin, not /rest/v1, /storage/v1, or another
  // service path. The SDK appends those paths itself.
  supabaseUrl = parsed.origin;
} catch {
  throw new Error(
    'VITE_SUPABASE_URL must be a valid Supabase project URL, such as https://your-project.supabase.co.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ── Types ────────────────────────────────────────────────────────────────────

export type Medicine = {
  id: string;
  medicine_name: string;
  buyer: string;
  amount_paid: number;
  purchase_date: string;
  receipt_url: string | null;
  created_at: string;
};

export type Payment = {
  id: string;
  family_name: string;
  amount: number;
  date: string;
  created_at: string;
};

export const MEMBERS = ['حەیران', 'جەیران', 'جەمال', 'جواد', 'ژیان'] as const;
export type Member = (typeof MEMBERS)[number];

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Upload a receipt image and return its public URL */
export async function uploadReceipt(file: File): Promise<string> {
  const ext = (file.name.split('.').pop() ?? 'jpg')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `receipt-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from('receipts').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('receipts').getPublicUrl(path);
  return data.publicUrl;
}
