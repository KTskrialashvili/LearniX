import { createClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "./config.js";

const authOptions = {
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false,
};

export const supabasePublic = createClient(
  supabaseUrl,
  supabasePublishableKey,
  { auth: authOptions },
);

export function supabaseForToken(token) {
  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: authOptions,
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });
}

export async function requireData(query) {
  const { data, error } = await query;
  if (error) {
    const requestError = new Error(error.message);
    requestError.status = error.code === "PGRST116" ? 404 : 400;
    requestError.code = error.code;
    requestError.details = error.details;
    requestError.hint = error.hint;
    throw requestError;
  }
  return data;
}
