/**
 * Placeholder authentication.
 * TODO: Replace with Supabase Auth (signInWithPassword / signUp / signOut).
 */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function login(email: string, _password: string) {
  await delay(700);
  return { id: "demo-user", email };
}

export async function signUp(name: string, email: string, _password: string) {
  await delay(700);
  return { id: "demo-user", name, email };
}

export async function logout() {
  await delay(300);
}