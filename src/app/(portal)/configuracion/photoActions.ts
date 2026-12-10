"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth/getAuthenticatedUser";
import {
  PROFESSIONAL_PHOTO_BUCKET,
  PROFESSIONAL_PHOTO_MAX_BYTES,
  buildProfessionalPhotoPath,
  isAllowedProfessionalPhotoMimeType,
  isStoredProfessionalPhotoPath,
  sniffImageMimeType,
} from "@/lib/validation/professionalPhoto";

export interface ProfilePhotoFormState {
  error: string | null;
  success: boolean;
}

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/** Best effort - nunca bloquea la operacion principal si falla (mismo
 * criterio que tryDeleteAthletePhoto en
 * perfiles/atleta/[id]/photoActions.ts). Nunca intenta borrar un valor
 * que no sea una ruta de este bucket (ver isStoredProfessionalPhotoPath)
 * - una URL antigua guardada directamente no es un objeto de Storage
 * que podamos eliminar. */
async function tryDeleteProfessionalPhoto(supabase: ServerSupabaseClient, path: string | null) {
  if (!path || !isStoredProfessionalPhotoPath(path)) return;
  await supabase.storage.from(PROFESSIONAL_PHOTO_BUCKET).remove([path]);
}

function revalidateProfile() {
  revalidatePath("/configuracion");
  revalidatePath("/inicio");
}

/**
 * Sube/sustituye o elimina la fotografia de perfil del PROPIO
 * profesional autenticado - a diferencia de updateAthletePhoto, no
 * recibe ningun id ajeno por FormData ni comprueba pertenencia a un
 * tercero: el unico destino posible es profiles.avatar_url de quien
 * esta autenticado (getAuthenticatedUser()), asi que no hay ninguna
 * identidad que falsificar desde el cliente.
 *
 * Mismo orden de operaciones que updateAthletePhoto (requisito ya
 * aplicado ahi: "evita eliminar la fotografia anterior hasta confirmar
 * que la nueva se ha guardado correctamente"): 1) subir el archivo
 * nuevo a un path nuevo (nunca se sobrescribe el anterior in-place),
 * 2) actualizar profiles.avatar_url para que apunte al nuevo path, 3)
 * SOLO SI lo anterior tuvo exito, borrar el objeto anterior.
 */
export async function updateProfilePhoto(
  _prev: ProfilePhotoFormState,
  formData: FormData
): Promise<ProfilePhotoFormState> {
  const user = await getAuthenticatedUser();
  if (!user) return { error: "Sesión no válida.", success: false };

  const supabase = await createClient();

  const { data: current, error: currentError } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (currentError) return { error: `No se pudo leer el perfil: ${currentError.message}`, success: false };
  const previousPath = current?.avatar_url ?? null;

  if (formData.get("remove_photo") === "1") {
    const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", user.id);
    if (error) return { error: `No se pudo quitar la foto: ${error.message}`, success: false };

    await tryDeleteProfessionalPhoto(supabase, previousPath);
    revalidateProfile();
    return { error: null, success: true };
  }

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona una fotografía.", success: false };
  }

  // Nunca confiar solo en lo que declara el navegador (file.type, el
  // accept= del input): tamaño y tipo real se validan aqui, en
  // servidor, antes de subir nada.
  if (file.size > PROFESSIONAL_PHOTO_MAX_BYTES) {
    return { error: "La imagen no puede superar los 5 MB.", success: false };
  }

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const realMimeType = sniffImageMimeType(header);
  if (!realMimeType || !isAllowedProfessionalPhotoMimeType(realMimeType)) {
    return { error: "Formato no admitido. Usa JPEG, PNG o WebP.", success: false };
  }

  const path = buildProfessionalPhotoPath(user.id, file.name, Date.now());
  const { error: uploadError } = await supabase.storage
    .from(PROFESSIONAL_PHOTO_BUCKET)
    .upload(path, file, { contentType: realMimeType, upsert: false });
  if (uploadError) {
    // El bucket professional-photos puede no existir todavia (su
    // creacion queda fuera de este cambio - ver informe de Fase 1): se
    // distingue ese caso con un mensaje explicito en vez de dejar pasar
    // el error generico de Supabase ("Bucket not found"), que no le
    // diria nada util a quien lo vea en pantalla.
    const missingBucket = /bucket not found/i.test(uploadError.message);
    return {
      error: missingBucket
        ? `La foto de perfil todavía no está disponible: falta crear el bucket de almacenamiento "${PROFESSIONAL_PHOTO_BUCKET}" en Supabase.`
        : `No se pudo subir la imagen: ${uploadError.message}`,
      success: false,
    };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: path })
    .eq("id", user.id);
  if (updateError) {
    return { error: `No se pudo guardar: ${updateError.message}`, success: false };
  }

  await tryDeleteProfessionalPhoto(supabase, previousPath);
  revalidateProfile();
  return { error: null, success: true };
}
