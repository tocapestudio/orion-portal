import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";
import type { ResourceType } from "@/lib/validation/resourceContent";
import { getAuthenticatedUser } from "@/lib/auth/getAuthenticatedUser";

export type ResourceRow = Database["core"]["Tables"]["resources"]["Row"];
export type ResourceVersionRow = Database["core"]["Tables"]["resource_versions"]["Row"];
export type ResourceFolderRow = Database["core"]["Tables"]["resource_folders"]["Row"];
export type ResourceImageRow = Database["core"]["Tables"]["resource_images"]["Row"];

/**
 * Recursos OFICIALES de ORION (owner_id IS NULL) de un tipo dado. El
 * filtro `.is("owner_id", null)` es alcance de la funcionalidad (separar
 * la lista oficial de la personal), no el control de seguridad - la
 * policy "professional lee resources visibles" (owner_id = auth.uid()
 * OR owner_id IS NULL) es quien decide de verdad qué filas puede ver
 * este profesional, con o sin este filtro.
 */
export async function getOfficialResources(resourceType: ResourceType): Promise<ResourceRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .eq("resource_type", resourceType)
    .is("owner_id", null)
    .is("trashed_at", null)
    .order("title", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Recursos PERSONALES ACTIVOS (no en la papelera) del profesional
 * autenticado, de un tipo dado. Mismo criterio que getOfficialResources:
 * los filtros de `.eq`/`.is` acotan el alcance de la lista, la policy de
 * RLS es la que realmente impide ver recursos de otro profesional. Ver
 * getMyTrashedResources() para el listado inverso (papelera).
 */
export async function getMyResources(resourceType: ResourceType): Promise<ResourceRow[]> {
  const supabase = await createClient();
  const user = await getAuthenticatedUser();
  if (!user) throw new Error("No hay sesión activa");

  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .eq("resource_type", resourceType)
    .eq("owner_id", user.id)
    .is("trashed_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Recursos PERSONALES en la papelera (trashed_at no nulo) del
 * profesional autenticado, de un tipo dado - listado inverso de
 * getMyResources().
 */
export async function getMyTrashedResources(resourceType: ResourceType): Promise<ResourceRow[]> {
  const supabase = await createClient();
  const user = await getAuthenticatedUser();
  if (!user) throw new Error("No hay sesión activa");

  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .eq("resource_type", resourceType)
    .eq("owner_id", user.id)
    .not("trashed_at", "is", null)
    .order("trashed_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Catálogo OFICIAL de ORION explorable desde Biblioteca → Recursos
 * ORION: los 3 resource_type reservados (ficha/session/
 * physical_material), SOLO owner_id IS NULL, SOLO status='ready' - un
 * recurso oficial en 'draft' es trabajo interno de ORION sin terminar,
 * y uno 'archived' ya no se ofrece para explorar/guardar de nuevo
 * (pero sigue existiendo para quien ya lo tuviera guardado, ver
 * getMySavedResources). Deliberadamente SIN el filtro por
 * resource_type que sí tiene getOfficialResources() - aquí se listan
 * los 3 tipos a la vez, nunca uno aparte.
 */
export async function getOfficialCatalogResources(): Promise<ResourceRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select("*")
    .is("owner_id", null)
    .in("resource_type", ["ficha", "session", "physical_material"])
    .eq("status", "ready")
    .is("trashed_at", null)
    .order("title", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export interface ResourceWithCurrentVersion {
  resource: ResourceRow;
  /** null si el recurso todavía no tiene ninguna versión (resources.
   * current_version_id es nullable - ver limitación de atomicidad
   * documentada para la futura RPC de creación). */
  version: ResourceVersionRow | null;
}

/**
 * Un recurso visible por RLS junto con su versión actual (si ya tiene
 * alguna). Devuelve null si el recurso no existe o no es visible para
 * el profesional autenticado - nunca distingue entre ambos casos, igual
 * que el resto de funciones de lectura de este proyecto que dependen
 * de RLS para decidir visibilidad.
 */
export async function getResourceWithCurrentVersion(
  resourceId: string
): Promise<ResourceWithCurrentVersion | null> {
  const supabase = await createClient();

  const { data: resource, error: resourceError } = await supabase
    .from("resources")
    .select("*")
    .eq("id", resourceId)
    .maybeSingle();
  if (resourceError) throw resourceError;
  if (!resource) return null;

  if (!resource.current_version_id) {
    return { resource, version: null };
  }

  const { data: version, error: versionError } = await supabase
    .from("resource_versions")
    .select("*")
    .eq("id", resource.current_version_id)
    .maybeSingle();
  if (versionError) throw versionError;

  return { resource, version: version ?? null };
}

/**
 * Todas las versiones de un recurso, en orden cronológico ascendente
 * (la más antigua primero). `core.resource_versions` no tiene ninguna
 * columna de número de versión - solo `created_at`, que en teoría
 * podría repetirse entre dos filas (incluso con el mismo timestamp, el
 * orden entre ellas no sería significativo). El `.order("id", ...)`
 * secundario NO aporta precisión cronológica real (los ids son
 * aleatorios, `gen_random_uuid()`) - solo garantiza que el orden
 * devuelto sea el MISMO en cada consulta (determinista), para que la
 * numeración calculada en la capa de presentación no "salte" entre
 * peticiones. RLS ("professional lee resource_versions visibles") ya
 * impide ver versiones de un recurso ajeno/no visible.
 */
export async function getResourceVersions(resourceId: string): Promise<ResourceVersionRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_versions")
    .select("*")
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Carpetas del profesional autenticado - RLS ("professional CRUD sus
 * resource_folders") ya las acota a las propias. */
export async function getMyResourceFolders(): Promise<ResourceFolderRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_folders")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Imágenes privadas ACTIVAS del profesional autenticado (is_active=true)
 * - las ocultas siguen existiendo para no romper fichas históricas que
 * las referencian (ver core.resource_image_has_references), pero no
 * deben ofrecerse para elegir en una ficha nueva.
 *
 * Devuelve `storage_path` (ruta estable de Storage), NUNCA una URL
 * firmada - esa se genera en el momento de renderizar, en la capa de
 * presentación, igual que ya hace getAthleteBoardPost() en perfil.ts
 * para board_post_media. No usar aquí, a propósito.
 */
export async function getMyActiveResourceImages(): Promise<ResourceImageRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resource_images")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
