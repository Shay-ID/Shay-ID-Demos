import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies. middleware.js handles refresh.
        }
      }
    }
  });
}

export async function getVerifiedOwner() {
  const supabase = await createClient();
  if (!supabase) return { configured: false, user: null };

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return { configured: true, user: null };

  const ownerId = process.env.OWNER_USER_ID;
  if (!ownerId || data.claims.sub !== ownerId) return { configured: true, user: null };

  return { configured: true, user: { id: data.claims.sub, email: data.claims.email ?? "" } };
}
