import { createClient } from "@/lib/supabase/server";
import { PROFESSIONAL_PHOTO_BUCKET, isStoredProfessionalPhotoPath } from "@/lib/validation/professionalPhoto";

export type PortalRole = "admin" | "professional" | "athlete" | "coach" | "researcher";

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  roles: PortalRole[];
}

const AVATAR_SIGNED_URL_TTL_SECONDS = 60 * 60;

/**
 * core.profiles.avatar_url admite el mismo doble formato que
 * athletes.profile_image (ver validation/professionalPhoto.ts): una
 * ruta del bucket privado professional-photos (necesita URL firmada
 * para poder mostrarse) o una URL absoluta antigua ya servible tal
 * cual. Un fallo al firmar (p.ej. el bucket professional-photos
 * todavia no existe - ver informe de Fase 1, su creacion queda fuera
 * de este cambio) se trata igual que "sin foto" (null) en vez de
 * romper getCurrentUser() para toda la pantalla.
 */
async function resolveAvatarUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  avatarUrl: string | null
): Promise<string | null> {
  if (!avatarUrl) return null;
  if (!isStoredProfessionalPhotoPath(avatarUrl)) return avatarUrl;

  const { data } = await supabase.storage
    .from(PROFESSIONAL_PHOTO_BUCKET)
    .createSignedUrl(avatarUrl, AVATAR_SIGNED_URL_TTL_SECONDS);
  return data?.signedUrl ?? null;
}

/**
 * Usuario autenticado + sus roles, leidos directamente de
 * core.profiles / core.user_roles respetando RLS (cada usuario
 * solo puede leer su propia fila - no hay ningun bypass aqui).
 * Devuelve null si no hay sesion.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, avatar_url, email")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role_id").eq("user_id", user.id),
  ]);

  return {
    id: user.id,
    email: profile?.email ?? user.email ?? null,
    fullName: profile?.full_name ?? null,
    avatarUrl: await resolveAvatarUrl(supabase, profile?.avatar_url ?? null),
    roles: (roleRows ?? []).map((r) => r.role_id as PortalRole),
  };
}

export function roleLabel(role: PortalRole): string {
  switch (role) {
    case "admin":
      return "Administrador";
    case "professional":
      return "Profesional";
    case "athlete":
      return "Usuario";
    case "coach":
      return "Entrenador";
    case "researcher":
      return "Investigador";
    default:
      return role;
  }
}
