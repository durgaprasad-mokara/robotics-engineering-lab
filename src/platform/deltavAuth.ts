/**
 * Google OAuth integration via Supabase Auth (with safe guest-progress preservation).
 * Requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.
 */

export interface DvUser {
  id: string;
  email: string;
  name: string;
}

const SUPABASE_URL = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined;
const SUPABASE_ANON = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY : undefined;

export function isGoogleAuthConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_ANON);
}

export function startGoogleOAuth(): { ok: boolean; message: string } {
  if (!SUPABASE_URL || !SUPABASE_ANON) {
    return {
      ok: false,
      message: 'Google OAuth requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local. Continue in Guest Mode or configure Supabase Auth.',
    };
  }
  if (typeof window === 'undefined') return { ok: false, message: 'Browser required.' };
  const redirectTo = `${window.location.origin}/#deltav`;
  const url = `${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  window.location.assign(url);
  return { ok: true, message: 'Redirecting to Google sign-in…' };
}

export async function checkOAuthRedirect(): Promise<DvUser | null> {
  if (typeof window === 'undefined' || !SUPABASE_URL || !SUPABASE_ANON) return null;
  const hash = window.location.hash;
  const m = /access_token=([^&]+)/.exec(hash);
  if (!m) return null;
  const token = decodeURIComponent(m[1]!);
  try {
    const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const u = (await r.json()) as { id?: string; email?: string; user_metadata?: { full_name?: string; name?: string } };
    if (!u.id || !u.email) return null;
    try { history.replaceState(null, '', '#deltav'); } catch { /* ignore */ }
    return { id: u.id, email: u.email, name: u.user_metadata?.full_name || u.user_metadata?.name || u.email };
  } catch {
    return null;
  }
}
