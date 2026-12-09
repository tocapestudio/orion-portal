"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";
import { validateSessionContent } from "@/lib/validation/sessionContent";
import { buildSessionContentPayload, mapSessionErrorsToFields, type SessionFormValues } from "./sessionForm";
import { getAuthenticatedUserResult } from "@/lib/auth/getAuthenticatedUser";
import type { StaleSessionResult } from "@/lib/retryOnStaleSession";
import { checkSessionActionAuth } from "./sessionAuthGate.ts";

export interface SessionFormState {
  error: string | null;
  fieldErrors: Record<string, string> | null;
  success: boolean;
  /** Id del recurso recién creado - createSession lo necesita para que
   * el cliente navegue directamente al constructor de bloques, en vez
   * de quedarse en un formulario de "datos generales" sin forma de
   * añadir bloques todavía. */
  resourceId?: string;
}

/**
 * Crea una sesión (core.resources, resource_type='session') + su
 * primera versión (core.resource_versions) de forma atómica, vía
 * core.create_resource_with_version - LA MISMA RPC reutilizada de
 * Fichas (ampliada para aceptar p_resource_type), nunca una función
 * paralela. owner_id/created_by nunca se envían: la RPC los resuelve
 * siempre con auth.uid() en el servidor de Postgres. El estado inicial
 * es siempre 'draft'.
 */
export async function createSession(
  values: SessionFormValues
): Promise<SessionFormState | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida.", fieldErrors: null, success: false };

  const payload = buildSessionContentPayload(values);

  // Validación exclusivamente vía sessionContent.ts - no se duplican
  // reglas aquí, igual que createFicha con resourceContent.ts.
  const result = validateSessionContent(payload);
  if (!result.valid) {
    return {
      error: result.errors[0].message,
      fieldErrors: mapSessionErrorsToFields(result.errors),
      success: false,
    };
  }

  const { data: resourceId, error } = await supabase.rpc("create_resource_with_version", {
    p_content: result.content as unknown as Json,
    p_resource_type: "session",
  });
  if (error) {
    return { error: `No se pudo guardar la sesión: ${error.message}`, fieldErrors: null, success: false };
  }

  revalidatePath("/biblioteca/mis-sesiones");
  return { error: null, fieldErrors: null, success: true, resourceId: resourceId as string };
}

/**
 * Guarda una modificación de una sesión propia ya existente (draft o
 * ready), vía core.create_resource_version - la misma RPC que ya usa
 * updateFicha (type-agnostic: no comprueba resource_type, solo
 * owner_id/status/trashed_at). Nunca cambia el estado del recurso.
 */
export async function updateSession(
  resourceId: string,
  values: SessionFormValues
): Promise<SessionFormState | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida.", fieldErrors: null, success: false };

  const payload = buildSessionContentPayload(values);
  const result = validateSessionContent(payload);
  if (!result.valid) {
    return {
      error: result.errors[0].message,
      fieldErrors: mapSessionErrorsToFields(result.errors),
      success: false,
    };
  }

  const { error } = await supabase.rpc("create_resource_version", {
    p_resource_id: resourceId,
    p_content: result.content as unknown as Json,
  });
  if (error) {
    return { error: `No se pudo guardar los cambios: ${error.message}`, fieldErrors: null, success: false };
  }

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null, fieldErrors: null, success: true };
}

/**
 * Transición draft -> ready, vía core.mark_resource_ready - misma RPC
 * que markFichaReady, sin ningún cambio (ya era type-agnostic).
 */
export async function markSessionReady(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { error } = await supabase.rpc("mark_resource_ready", { p_resource_id: resourceId });
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/**
 * Transición ready -> archived, vía core.archive_resource - ampliada en
 * esta fase para aceptar resource_type='session' además de 'ficha'.
 */
export async function archiveSession(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { error } = await supabase.rpc("archive_resource", { p_resource_id: resourceId });
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/** Transición archived -> ready, vía core.unarchive_resource (misma
 * ampliación que archiveSession). */
export async function unarchiveSession(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { error } = await supabase.rpc("unarchive_resource", { p_resource_id: resourceId });
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/** Envía una sesión propia a la papelera (trashed_at = ahora) - mismo
 * update directo que trashFicha (la policy de UPDATE ya acota a
 * owner_id = auth.uid()). */
export async function trashSession(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { error } = await supabase
    .from("resources")
    .update({ trashed_at: new Date().toISOString() })
    .eq("id", resourceId);
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/** Restaura una sesión de la papelera (trashed_at = null) - recupera
 * exactamente el status que tenía, igual que restoreFicha. */
export async function restoreSession(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { error } = await supabase
    .from("resources")
    .update({ trashed_at: null })
    .eq("id", resourceId);
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/**
 * Elimina definitivamente una sesión ya en la papelera - mismo criterio
 * de defensa en profundidad que deleteFichaPermanently: comprobación
 * EXPLÍCITA de propietario y trashed_at antes del DELETE, nunca solo
 * confiando en la policy de RLS para esta operación irreversible.
 */
export async function deleteSessionPermanently(
  resourceId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { data: resource, error: fetchError } = await supabase
    .from("resources")
    .select("owner_id, trashed_at")
    .eq("id", resourceId)
    .maybeSingle();
  if (fetchError) return { error: fetchError.message };
  if (!resource) return { error: "La sesión no existe o no es accesible." };
  if (resource.owner_id !== auth.userId) {
    return { error: "No puedes eliminar definitivamente una sesión que no es tuya." };
  }
  if (!resource.trashed_at) {
    return { error: "Solo se pueden eliminar definitivamente sesiones que ya están en la papelera." };
  }

  const { error } = await supabase.from("resources").delete().eq("id", resourceId);
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  return { error: null };
}

/**
 * Recupera una versión anterior creando una versión NUEVA con su mismo
 * contenido, vía core.create_resource_version - mismo criterio que
 * restoreFichaVersion: valida con el esquema ACTUAL antes de llamar a
 * la RPC, nunca crea una versión parcial si el contenido guardado ya no
 * es válido.
 */
export async function restoreSessionVersion(
  resourceId: string,
  versionId: string
): Promise<{ error: string | null } | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida." };

  const { data: version, error: fetchError } = await supabase
    .from("resource_versions")
    .select("resource_id, content")
    .eq("id", versionId)
    .maybeSingle();
  if (fetchError) return { error: fetchError.message };
  if (!version || version.resource_id !== resourceId) {
    return { error: "La versión no existe o no pertenece a esta sesión." };
  }

  const result = validateSessionContent(version.content);
  if (!result.valid) {
    return { error: "El contenido de esa versión ya no es válido y no se puede recuperar." };
  }

  const { error } = await supabase.rpc("create_resource_version", {
    p_resource_id: resourceId,
    p_content: result.content as unknown as Json,
  });
  if (error) return { error: error.message };

  revalidatePath("/biblioteca/mis-sesiones");
  revalidatePath(`/biblioteca/mis-sesiones/${resourceId}`);
  return { error: null };
}

/**
 * Duplica una sesión VISIBLE (propia u oficial - RLS ya decide
 * visibilidad en el SELECT, igual que el resto de lecturas de este
 * proyecto) como una sesión nueva e INDEPENDIENTE: mismo contenido
 * (mismas referencias a ejercicios/evaluaciones/fichas/material físico,
 * nunca copiadas sus tablas de origen - solo sus ids), pero con un
 * resource_id/historial de versiones propios, en 'draft' y siempre
 * propiedad del usuario autenticado. Editar la copia nunca afecta a la
 * original porque create_resource_with_version solo inserta filas
 * nuevas - no hay ninguna fila compartida entre ambas.
 */
/** Núcleo compartido por duplicateSession() y duplicateSessionRetryable()
 * una vez que cada una ya resolvió su propio usuario - mismo criterio
 * que fetchMyAthletesForUser() en lib/data/athletes.ts. */
async function performDuplicateSession(
  supabase: Awaited<ReturnType<typeof createClient>>,
  resourceId: string
): Promise<SessionFormState> {
  const { data: resource, error: resourceError } = await supabase
    .from("resources")
    .select("current_version_id")
    .eq("id", resourceId)
    .maybeSingle();
  if (resourceError) return { error: resourceError.message, fieldErrors: null, success: false };
  if (!resource || !resource.current_version_id) {
    return { error: "La sesión no existe o no tiene contenido para duplicar.", fieldErrors: null, success: false };
  }

  const { data: version, error: versionError } = await supabase
    .from("resource_versions")
    .select("content")
    .eq("id", resource.current_version_id)
    .maybeSingle();
  if (versionError) return { error: versionError.message, fieldErrors: null, success: false };

  const result = validateSessionContent(version?.content);
  if (!result.valid) {
    return { error: "El contenido de esta sesión no es válido y no se puede duplicar.", fieldErrors: null, success: false };
  }

  const duplicatedContent = { ...result.content, title: `${result.content.title} (copia)` };

  const { data: newResourceId, error } = await supabase.rpc("create_resource_with_version", {
    p_content: duplicatedContent as unknown as Json,
    p_resource_type: "session",
  });
  if (error) return { error: `No se pudo duplicar la sesión: ${error.message}`, fieldErrors: null, success: false };

  revalidatePath("/biblioteca/mis-sesiones");
  return { error: null, fieldErrors: null, success: true, resourceId: newResourceId as string };
}

/**
 * Sin cambios de comportamiento: sigue usando supabase.auth.getUser()
 * directamente. Se mantiene así (en vez de migrarla, como el resto de
 * esta file) porque RecursoOrionActions.tsx (Recursos ORION, fuera de
 * alcance de este cambio) la reutiliza íntegramente y depende de su
 * forma de retorno actual (SessionFormState, sin StaleSessionResult).
 * Ver duplicateSessionRetryable() para la variante usada dentro de
 * Mis Sesiones.
 */
export async function duplicateSession(resourceId: string): Promise<SessionFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida.", fieldErrors: null, success: false };

  return performDuplicateSession(supabase, resourceId);
}

/**
 * Igual que duplicateSession(), pero usa getAuthenticatedUserResult()
 * para distinguir "sin sesión" de un fallo transitorio de renovación
 * de sesión (refresh_token_already_used) - devuelve StaleSessionResult
 * en ese caso para que retryOnStaleSession() (en el cliente) pueda
 * reintentar una vez. Único consumidor: SessionDetailClient.tsx.
 */
export async function duplicateSessionRetryable(
  resourceId: string
): Promise<SessionFormState | StaleSessionResult> {
  const supabase = await createClient();
  const { user, error: authError } = await getAuthenticatedUserResult();
  const auth = checkSessionActionAuth(user?.id, authError?.code);
  if (!auth.ok) return auth.result ?? { error: "Sesión no válida.", fieldErrors: null, success: false };

  return performDuplicateSession(supabase, resourceId);
}
