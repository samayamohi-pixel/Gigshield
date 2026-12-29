/**
 * Authentication layer using Supabase Auth when VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are configured; falls back to local session storage in demo mode.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type AuthSession = {
  id: string;
  name?: string | undefined;
  email: string;
  accessToken?: string | undefined;
  provider: "supabase" | "local-demo";
};

const SESSION_KEY = "gigshield_session_v1";

const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const supabaseAnonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined;

export const isFrontendSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith("http") &&
    !supabaseUrl.includes("your_supabase"),
);

export const supabaseClient: SupabaseClient | null = isFrontendSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

function persistLocal(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  if (!session) window.localStorage.removeItem(SESSION_KEY);
  else window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function getActiveSession(): Promise<AuthSession | null> {
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    const s = data.session;
    if (s?.user) {
      return {
        id: s.user.id,
        email: s.user.email ?? "",
        name: (s.user.user_metadata?.["full_name"] as string | undefined) ?? undefined,
        accessToken: s.access_token,
        provider: "supabase",
      };
    }
    return null;
  }

  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function getCurrentSessionSync(): AuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export async function login(email: string, password: string): Promise<AuthSession> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (!data.session || !data.user) throw new Error("Unable to start session");
    const session: AuthSession = {
      id: data.user.id,
      email: data.user.email ?? email,
      name: (data.user.user_metadata?.["full_name"] as string | undefined) ?? undefined,
      accessToken: data.session.access_token,
      provider: "supabase",
    };
    persistLocal(session);
    return session;
  }

  const session: AuthSession = {
    id: "demo-user",
    email,
    name: email.split("@")[0],
    provider: "local-demo",
  };
  persistLocal(session);
  return session;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
): Promise<AuthSession> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sign-up did not return a user");
    const session: AuthSession = {
      id: data.user.id,
      email: data.user.email ?? email,
      name,
      accessToken: data.session?.access_token,
      provider: "supabase",
    };
    if (data.session) persistLocal(session);
    return session;
  }

  const session: AuthSession = { id: "demo-user", name, email, provider: "local-demo" };
  persistLocal(session);
  return session;
}

export async function logout(): Promise<void> {
  if (supabaseClient) {
    await supabaseClient.auth.signOut().catch(() => {});
  }
  persistLocal(null);
}
