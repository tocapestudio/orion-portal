"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface GeneralFormState {
  error: string | null;
  success: boolean;
}

export async function updateAthleteGeneral(
  _prev: GeneralFormState,
  formData: FormData
): Promise<GeneralFormState> {
  const supabase = await createClient();

  const athleteId = String(formData.get("athlete_id") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const birthDate = String(formData.get("birth_date") ?? "") || null;
  const gender = String(formData.get("gender") ?? "") || null;
  const dominantHand = String(formData.get("dominant_hand") ?? "") || null;
  const dominantFoot = String(formData.get("dominant_foot") ?? "") || null;
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  // Checkboxes de programa (name="programs", multiple) - mismo nombre de
  // campo/formato que ya usa el formulario de creacion de atleta
  // (perfiles/nuevo/actions.ts, formData.getAll("programs")): el modelo
  // real (core.athlete_programs) es muchos-a-muchos, nunca un unico
  // programa por atleta, asi que esto es una seleccion multiple, no un
  // <select> de una sola opcion.
  const programIds = formData.getAll("programs").map(String);

  if (!athleteId || !fullName) {
    return { error: "El nombre es obligatorio.", success: false };
  }

  const { error } = await supabase
    .from("athletes")
    .update({
      full_name: fullName,
      birth_date: birthDate,
      gender,
      dominant_hand: dominantHand,
      dominant_foot: dominantFoot,
      email,
      phone,
      notes,
    })
    .eq("id", athleteId);

  if (error) return { error: `No se pudo guardar: ${error.message}`, success: false };

  // core.athlete_programs conserva historial de participaciones (status +
  // started_at/ended_at/end_reason, identidad visual 2.0 / Bloque 2) -
  // esta acción ya NUNCA borra ni cambia el estado de una participación
  // existente, solo puede AÑADIR. Los checkboxes desmarcados de un
  // programa ya activo se ignoran a propósito (finalizar/retirar vive en
  // su propia acción dedicada, con confirmación en 2 pasos - todavía no
  // implementada); por eso ProgramBadgesEditor deshabilita el checkbox de
  // cualquier programa ya activo, para no sugerir que desmarcarlo aquí
  // tiene efecto. Solo se inserta una fila nueva para los programas
  // marcados que AÚN NO tengan una participación activa (alta nueva o
  // reincorporación tras una anterior ya finalizada/retirada - nunca se
  // reutiliza esa fila antigua).
  if (programIds.length > 0) {
    const { data: activeRows, error: activeError } = await supabase
      .from("athlete_programs")
      .select("program_id")
      .eq("athlete_id", athleteId)
      .eq("status", "active");
    if (activeError) {
      return {
        error: `Se guardaron los datos, pero no se pudo comprobar el programa: ${activeError.message}`,
        success: false,
      };
    }

    const alreadyActive = new Set((activeRows ?? []).map((r) => r.program_id));
    const toInsert = programIds.filter((programId) => !alreadyActive.has(programId));

    if (toInsert.length > 0) {
      const { error: insertError } = await supabase.from("athlete_programs").insert(
        toInsert.map((program_id) => ({
          athlete_id: athleteId,
          program_id,
          status: "active",
          started_at: new Date().toISOString(),
        }))
      );
      if (insertError) {
        return {
          error: `Se guardaron los datos, pero no se pudo actualizar el programa: ${insertError.message}`,
          success: false,
        };
      }
    }
  }

  revalidatePath(`/perfiles/atleta/${athleteId}/general`);
  revalidatePath(`/perfiles/atleta/${athleteId}`);
  revalidatePath("/perfiles");
  return { error: null, success: true };
}
