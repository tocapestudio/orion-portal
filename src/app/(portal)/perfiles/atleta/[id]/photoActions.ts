"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyActiveAthleteIds } from "@/lib/data/athleteOwnership";
import { ATHLETE_PHOTO_BUCKET } from "@/lib/data/athletes";
import {
  ATHLETE_PHOTO_MAX_BYTES,
  buildAthletePhotoPath,
  isAllowedAthletePhotoMimeType,
  isStoredAthletePhotoPath,
  sniffImageMimeType,
} from "@/lib/validation/athletePhoto";

export interface AthletePhotoFormState {
  error: string | null;
  success: boolean;
}

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Comprobacion de pertenencia EXPLICITA, ademas de la RLS/policies de
 * Storage (mismo motivo que getAthleteById en lib/data/athletes.ts):
 * este Server Action nunca debe confiar solo en que esas policies
 * existan y esten bien configuradas - si por error no lo estuvieran,
 * esta comprobacion sigue bloqueando el acceso por su cuenta.
 */
async function assertOwnsAthlete(supabase: ServerSupabaseClient, athleteId: string): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "Sesión no válida.";

  const athleteIds = await getMyActiveAthleteIds(supabase, user.id);
  if (!athleteIds.includes(athleteId)) return "No tienes acceso a este deportista.";
  return null;
}

/** Best effort - nunca bloquea la operación principal si falla (mismo
 * criterio que tryDeleteStorageObject en mis-materiales/actions.ts).
 * Nunca intenta borrar un valor que no sea una ruta de este bucket
 * (ver isStoredAthletePhotoPath) - una URL antigua guardada
 * directamente no es un objeto de Storage que podamos eliminar. */
async function tryDeleteAthletePhoto(supabase: ServerSupabaseClient, path: string | null) {
  if (!path || !isStoredAthletePhotoPath(path)) return;
  await supabase.storage.from(ATHLETE_PHOTO_BUCKET).remove([path]);
}

function revalidateAthlete(athleteId: string) {
  revalidatePath(`/perfiles/atleta/${athleteId}`);
  revalidatePath("/perfiles");
}

/**
 * Sube/sustituye o elimina la fotografia de un atleta. Un unico Server
 * Action para los dos casos (igual que updateAthleteGeneral) - el modo
 * se decide por que boton disparo el submit (ver remove_photo en
 * AthletePhotoEditor.tsx, name/value de un <button type="submit">, solo
 * presente en el FormData si fue ESE boton el pulsado).
 *
 * Orden de operaciones deliberado para eliminar (requisito explicito
 * "evita eliminar la fotografia anterior hasta confirmar que la nueva
 * se ha guardado correctamente"): 1) subir el archivo nuevo a un path
 * nuevo (nunca se sobrescribe el anterior in-place), 2) actualizar
 * athletes.profile_image para que apunte al nuevo path, 3) SOLO SI lo
 * anterior tuvo exito, borrar el objeto anterior. Si el paso 2 falla,
 * la fila sigue apuntando a la foto anterior (que sigue intacta) y el
 * archivo recien subido queda huerfano (mismo criterio ya aceptado en
 * mis-materiales/actions.ts) en vez de perder ambas.
 */
export async function updateAthletePhoto(
  _prev: AthletePhotoFormState,
  formData: FormData
): Promise<AthletePhotoFormState> {
  const supabase = await createClient();
  const athleteId = String(formData.get("athlete_id") ?? "");
  if (!athleteId) return { error: "Falta el deportista.", success: false };

  const ownershipError = await assertOwnsAthlete(supabase, athleteId);
  if (ownershipError) return { error: ownershipError, success: false };

  const { data: current, error: currentError } = await supabase
    .from("athletes")
    .select("profile_image")
    .eq("id", athleteId)
    .maybeSingle();
  if (currentError) return { error: `No se pudo leer el deportista: ${currentError.message}`, success: false };
  const previousPath = current?.profile_image ?? null;

  if (formData.get("remove_photo") === "1") {
    const { error } = await supabase.from("athletes").update({ profile_image: null }).eq("id", athleteId);
    if (error) return { error: `No se pudo quitar la foto: ${error.message}`, success: false };

    await tryDeleteAthletePhoto(supabase, previousPath);
    revalidateAthlete(athleteId);
    return { error: null, success: true };
  }

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona una fotografía.", success: false };
  }

  // Nunca confiar solo en lo que declara el navegador (file.type, el
  // accept= del input): tamaño y tipo real se validan aqui, en
  // servidor, antes de subir nada.
  if (file.size > ATHLETE_PHOTO_MAX_BYTES) {
    return { error: "La imagen no puede superar los 5 MB.", success: false };
  }

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const realMimeType = sniffImageMimeType(header);
  if (!realMimeType || !isAllowedAthletePhotoMimeType(realMimeType)) {
    return { error: "Formato no admitido. Usa JPEG, PNG o WebP.", success: false };
  }

  const path = buildAthletePhotoPath(athleteId, file.name, Date.now());
  const { error: uploadError } = await supabase.storage
    .from(ATHLETE_PHOTO_BUCKET)
    .upload(path, file, { contentType: realMimeType, upsert: false });
  if (uploadError) return { error: `No se pudo subir la imagen: ${uploadError.message}`, success: false };

  const { error: updateError } = await supabase
    .from("athletes")
    .update({ profile_image: path })
    .eq("id", athleteId);
  if (updateError) {
    return { error: `No se pudo guardar: ${updateError.message}`, success: false };
  }

  await tryDeleteAthletePhoto(supabase, previousPath);
  revalidateAthlete(athleteId);
  return { error: null, success: true };
}
