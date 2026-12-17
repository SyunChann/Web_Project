import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Use the same server-controlled DB rule as RLS, never a nickname or user_metadata.
export async function isRecipeAdmin(client: SupabaseClient | null, user: User | null): Promise<boolean> {
  if (!client || !user || !user.email_confirmed_at || user.is_anonymous) return false;
  try {
    const { data, error } = await client.rpc("is_admin");
    return !error && data === true;
  } catch { return false; }
}
