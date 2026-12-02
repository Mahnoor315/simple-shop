import { createClient } from "@supabase/supabase-js";

// These two values come from your .env.local file (and from Vercel settings
// after deployment). They are safe to use in the browser because the database
// protects itself with Row Level Security (see database/schema.sql).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase settings. Create .env.local (or add Vercel environment variables) with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
