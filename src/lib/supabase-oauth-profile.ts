import { supabaseAdmin } from "@/lib/supabase-admin";

type OAuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

const isStorefrontProvider = (provider: unknown): provider is "google" | "github" =>
  provider === "google" || provider === "github";

export function shouldSyncOAuthProfile(path: string, provider: unknown = undefined) {
  if (path === "/callback/:id") return isStorefrontProvider(provider);
  return path === "/callback/google" || path === "/callback/github";
}

export function buildOAuthProfileRow(user: OAuthUser, now = new Date()) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    email_verified: user.emailVerified,
    updated_at: now.toISOString(),
  };
}

export async function syncOAuthProfileToSupabase(user: OAuthUser) {
  try {
    // The existing public.user table is server-only. Do not merge by email:
    // historical rows with different app IDs must never be overwritten.
    const { error } = await supabaseAdmin
      .schema("public")
      .from("user")
      .upsert(buildOAuthProfileRow(user), { onConflict: "id" })
      .abortSignal(AbortSignal.timeout(2500));

    if (error) {
      console.warn(error.code === "23505"
        ? "OAuth profile sync skipped: existing profile conflicts with the account ID."
        : "OAuth profile sync failed; will retry on the next OAuth sign-in.");
    }
  } catch {
    console.warn("OAuth profile sync unavailable; will retry on the next OAuth sign-in.");
  }
}
