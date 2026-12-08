"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface EnrollProgramResult {
  error: string | null;
}

/**
 * Incorpora a un atleta a un programa (PRISMA/KERATOS/AVANZA) - SIEMPRE
 * una fila nueva (nunca reactiva ni reescribe una participación anterior
 * ya finalizada/retirada del mismo programa, aunque exista). La RLS
 * ("professional gestiona athlete_programs de sus atletas", vía
 * is_professional_of_athlete) es la única comprobación real de permiso -
 * no se duplica aquí, mismo criterio que el resto de Server Actions del
 * proyecto (ver updateAthleteClub/updateAthleteCategory).
 *
 * La unicidad de "una sola participación activa por (athlete_id,
 * program_id)" la impone el índice parcial
 * athlete_programs_one_active_per_program - esta función no hace un
 * SELECT previo para comprobarlo (tendría ventana de carrera entre dos
 * altas casi simultáneas), intenta el INSERT directamente y traduce el
 * error de PostgreSQL si la base de datos lo rechaza.
 */
export async function enrollAthleteInProgram(
  athleteId: string,
  programId: string
): Promise<EnrollProgramResult> {
  if (!athleteId || !programId) {
    return { error: "Falta el atleta o el programa." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida." };

  const { error } = await supabase.from("athlete_programs").insert({
    athlete_id: athleteId,
    program_id: programId,
    status: "active",
    started_at: new Date().toISOString(),
  });

  if (error) {
    // 23505 = unique_violation - el índice parcial athlete_programs_
    // one_active_per_program ya rechazó una segunda fila 'active' del
    // mismo (athlete_id, program_id), incluida una condición de carrera
    // entre dos solicitudes casi simultáneas.
    if (error.code === "23505") {
      return { error: "Ya existe una participación activa en este programa." };
    }
    // 23503 = foreign_key_violation - program_id no existe en core.programs.
    if (error.code === "23503") {
      return { error: "Programa no válido." };
    }
    return { error: `No se pudo incorporar al programa: ${error.message}` };
  }

  revalidatePath(`/perfiles/atleta/${athleteId}/general`);
  revalidatePath(`/perfiles/atleta/${athleteId}`);
  revalidatePath("/perfiles");
  return { error: null };
}

export type ProgramParticipationOutcome = "completed" | "withdrawn";

export interface EndParticipationResult {
  error: string | null;
}

/**
 * Finaliza (completa o retira) una participación - SIEMPRE un UPDATE de
 * la fila activa existente, nunca un DELETE ni una modificación de
 * ninguna otra fila/tabla. Usa el cliente Supabase normal (sujeto a RLS,
 * nunca service role) - la política "professional gestiona
 * athlete_programs de sus atletas" (vía is_professional_of_athlete) ya
 * permite este UPDATE sin depender del estado de la participación
 * (verificado en la auditoría de la Fase 2A: ninguna policy de esta
 * tabla distingue por status).
 *
 * El filtro `.eq("status", "active")` en el UPDATE es una protección
 * EXPLÍCITA adicional, no solo la que ya daría la RLS: evita que una
 * doble finalización (doble clic, dos pestañas) complete una
 * participación que ya se cerró - si la fila ya no está activa, el
 * UPDATE afecta 0 filas y se traduce en un error claro, no un éxito
 * silencioso ni una sobrescritura de ended_at/end_reason ya guardados.
 */
export async function endAthleteProgramParticipation(
  participationId: string,
  outcome: ProgramParticipationOutcome,
  reason?: string
): Promise<EndParticipationResult> {
  if (!participationId) {
    return { error: "Falta la participación a finalizar." };
  }
  if (outcome !== "completed" && outcome !== "withdrawn") {
    return { error: "Resultado de finalización no válido." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida." };

  const trimmedReason = reason?.trim() || null;

  const { data, error } = await supabase
    .from("athlete_programs")
    .update({
      status: outcome,
      ended_at: new Date().toISOString(),
      end_reason: trimmedReason,
    })
    .eq("id", participationId)
    .eq("status", "active")
    .select("athlete_id");

  if (error) {
    return { error: `No se pudo finalizar la participación: ${error.message}` };
  }
  if (!data || data.length === 0) {
    return {
      error: "Esta participación ya no está activa, o no tienes acceso a ella.",
    };
  }

  const athleteId = data[0].athlete_id;
  revalidatePath(`/perfiles/atleta/${athleteId}/general`);
  revalidatePath(`/perfiles/atleta/${athleteId}`);
  revalidatePath("/perfiles");
  return { error: null };
}
