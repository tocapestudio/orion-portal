import { cache } from "react";
import type { AuthError, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export interface AuthenticatedUserResult {
  user: User | null;
  error: AuthError | null;
}

/**
 * Llamada real a supabase.auth.getUser(), deduplicada una sola vez
 * por peticion con cache() de React (ambito por peticion, aislado
 * entre usuarios - no persiste entre peticiones distintas ni entre
 * invocaciones independientes de Server Actions). Tanto
 * getAuthenticatedUser() como getAuthenticatedUserResult() leen de
 * esta misma llamada cacheada, así que exponer el error no añade un
 * segundo round-trip a Supabase.
 */
const resolveAuthenticatedUser = cache(async (): Promise<AuthenticatedUserResult> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { user, error };
});

/**
 * Resuelve el usuario autenticado una sola vez por petición. Evita
 * que cada funcion de src/lib/data/*.ts dispare su propio round-trip
 * a supabase.auth.getUser(). Firma y comportamiento sin cambios para
 * los consumidores existentes: sigue devolviendo solo el usuario (o
 * null), descartando el error de autenticación como siempre.
 */
export const getAuthenticatedUser = cache(async (): Promise<User | null> => {
  const { user } = await resolveAuthenticatedUser();
  return user;
});

/**
 * Igual que getAuthenticatedUser(), pero conserva tambien el error de
 * autenticacion (p.ej. AuthApiError con code "refresh_token_already_used")
 * en vez de descartarlo - para que un futuro consumidor pueda distinguir
 * esa condicion transitoria de una sesion realmente inexistente. No
 * introduce reintentos ni cambia el comportamiento de getAuthenticatedUser().
 */
export const getAuthenticatedUserResult = resolveAuthenticatedUser;
