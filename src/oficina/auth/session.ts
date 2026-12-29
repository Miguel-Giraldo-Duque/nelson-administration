import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Local GoTrue demo key for the Oficina JWT secret. Not a production credential. */
const OFICINA_ANON_KEY =
  (import.meta.env.VITE_OFICINA_ANON_KEY as string | undefined) ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJvbGUiOiJhbm9uIiwiZXhwIjoxOTgzODEyOTk2fQ.wtjgMUeeqKnEpDXTocG5FSxZuKGVDGLbgJjyVFEo8C8";

export const OFICINA_AUTH_EMAIL = "nelson@oficina.local";
export const OFICINA_AUTH_STORAGE_KEY = "oficina-auth";

let client: SupabaseClient | null = null;

export function oficinaAuthClient(): SupabaseClient {
  if (!client) {
    const url =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://127.0.0.1:5175";
    client = createClient(url, OFICINA_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storageKey: OFICINA_AUTH_STORAGE_KEY,
      },
    });
  }
  return client;
}

export async function oficinaAuthDisponible(): Promise<boolean> {
  try {
    const res = await fetch("/auth/v1/health", {
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function oficinaSesionActiva(): Promise<boolean> {
  if (!(await oficinaAuthDisponible())) return false;
  const { data } = await oficinaAuthClient().auth.getSession();
  return Boolean(data.session);
}

export async function oficinaEntrar(clave: string): Promise<boolean> {
  if (!clave) return false;
  if (await oficinaAuthDisponible()) {
    const { error } = await oficinaAuthClient().auth.signInWithPassword({
      email: OFICINA_AUTH_EMAIL,
      password: clave,
    });
    return !error;
  }
  const local =
    (import.meta.env.VITE_OFICINA_PASSWORD as string | undefined) || "nelson";
  return clave === local;
}

export async function oficinaSalir(): Promise<void> {
  if (await oficinaAuthDisponible()) {
    await oficinaAuthClient().auth.signOut();
  }
}
