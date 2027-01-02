import "server-only";

import { createClient } from "@supabase/supabase-js";

import { menuReadFetch } from "@/lib/server/menu-read-retry";
import { supabaseUrl } from "./env";
import type { Database } from "./types";

export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase admin environment variables.");
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: { fetch: menuReadFetch },
  });
}
