/**
 * Local session helper (ready to swap in Supabase Auth when VITE_SUPABASE_URL is set).
 */
export type AuthSession = { id: string; name?: string; email: string };

const SESSION_KEY = "gigshield_session_v1";

export function getCurrentSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export async function login(email: string, _password: string): Promise<AuthSession> {
  const session: AuthSession = { id: "demo-user", email };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

export async function signUp(name: string, email: string, _password: string): Promise<AuthSession> {
  const session: AuthSession = { id: "demo-user", name, email };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

export async function logout(): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_KEY);
  }
}
