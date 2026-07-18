import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Prefer a private local environment file. The example fallback keeps the
// current university demo setup working while the values are moved to .env.
for (const file of [".env", ".env.local", ".env.example"]) {
  if (existsSync(file)) loadEnvFile(file);
}

export const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL;

export const supabasePublishableKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Supabase configuration is missing. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.",
  );
}
