import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type Program = Database["core"]["Tables"]["programs"]["Row"];

/** Orden de presentacion fijo (no alfabetico) usado en toda la UI del Portal. */
const DISPLAY_ORDER = ["prisma", "keratos", "avanza"];

export async function getPrograms(): Promise<Program[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("programs").select("*").eq("active", true);
  return (data ?? []).sort(
    (a, b) => DISPLAY_ORDER.indexOf(a.id) - DISPLAY_ORDER.indexOf(b.id)
  );
}

/** Programas en los que el atleta participa AHORA MISMO (status='active').
 * Usar aquí, no en getAthleteProgramParticipations, en cualquier sitio que
 * necesite saber "qué programas tiene activos" (badges de cabecera, qué
 * tarjetas de contexto mostrar en General, filtros de listados) - una
 * participación finalizada/retirada no debe contar como programa vigente. */
export async function getAthleteProgramIds(athleteId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("athlete_programs")
    .select("program_id")
    .eq("athlete_id", athleteId)
    .eq("status", "active");
  return (data ?? []).map((r) => r.program_id);
}

export async function getAthletesByProgram(programId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("athlete_programs")
    .select("athlete_id")
    .eq("program_id", programId)
    .eq("status", "active");
  return (data ?? []).map((r) => r.athlete_id);
}

export type ProgramParticipationStatus = "active" | "completed" | "withdrawn";

export interface ProgramParticipation {
  id: string;
  programId: string;
  status: ProgramParticipationStatus;
  startedAt: string | null;
  endedAt: string | null;
  endReason: string | null;
  createdAt: string;
}

/** Historial COMPLETO de participaciones de un atleta en cualquier
 * programa, cualquier estado (activa, completada o retirada) - incluye
 * varios periodos del mismo programa si los hay. No resuelve aquí el
 * label/descripción del programa: los llamadores ya suelen tener
 * `getPrograms()` cargado (mismo patrón que el resto de la app, p.ej.
 * RosterClient), así que unir por programId ahí evita una consulta
 * redundante. Orden por created_at ascendente (nunca NULL, a diferencia
 * de started_at) - refleja el orden real de alta de cada fila, sin
 * inventar ningún otro criterio de fecha. */
export async function getAthleteProgramParticipations(
  athleteId: string
): Promise<ProgramParticipation[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("athlete_programs")
    .select("id, program_id, status, started_at, ended_at, end_reason, created_at")
    .eq("athlete_id", athleteId)
    .order("created_at", { ascending: true });

  return (data ?? []).map((r) => ({
    id: r.id,
    programId: r.program_id,
    status: r.status as ProgramParticipationStatus,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    endReason: r.end_reason,
    createdAt: r.created_at,
  }));
}
