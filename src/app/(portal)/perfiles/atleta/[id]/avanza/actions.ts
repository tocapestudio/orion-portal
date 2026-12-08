"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface WorkProfileFormState {
  error: string | null;
  success: boolean;
}

/**
 * Crea/actualiza core.athlete_work_profile (1:1 con athletes via PK
 * compartida). RLS es la unica proteccion real: solo admin o el
 * profesional vinculado al atleta tienen policy de escritura — si esta
 * accion la llama cualquier otro rol (ej. el propio atleta), el upsert
 * simplemente falla aqui abajo, no antes.
 */
export async function saveWorkProfile(
  _prev: WorkProfileFormState,
  formData: FormData
): Promise<WorkProfileFormState> {
  const supabase = await createClient();
  const athleteId = String(formData.get("athlete_id") ?? "");
  if (!athleteId) return { error: "Falta el atleta.", success: false };

  const occupation = String(formData.get("occupation") ?? "").trim() || null;
  const workplace = String(formData.get("workplace") ?? "").trim() || null;
  const workHours = String(formData.get("work_hours") ?? "").trim() || null;
  const workShiftType = String(formData.get("work_shift_type") ?? "").trim() || null;
  const visualNeeds = String(formData.get("visual_needs") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const { error } = await supabase.from("athlete_work_profile").upsert(
    {
      athlete_id: athleteId,
      occupation,
      workplace,
      work_hours: workHours,
      work_shift_type: workShiftType,
      visual_needs: visualNeeds,
      notes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "athlete_id" }
  );

  if (error) return { error: `No se pudo guardar: ${error.message}`, success: false };

  revalidatePath(`/perfiles/atleta/${athleteId}/avanza`);
  revalidatePath("/perfiles");
  revalidatePath("/perfiles/avanza");
  return { error: null, success: true };
}
