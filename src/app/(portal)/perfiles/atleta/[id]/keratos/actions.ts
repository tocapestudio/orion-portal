"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface ClubFormState {
  error: string | null;
  success: boolean;
}

/**
 * Cambia el club del atleta cerrando la membresia activa anterior
 * (status='ended', ended_at=now) y abriendo una nueva en
 * core.athlete_club, en vez de sobrescribir la fila — conserva el
 * historial de clubes igual que ya se hace con athlete_professional.
 */
export async function updateAthleteClub(
  _prev: ClubFormState,
  formData: FormData
): Promise<ClubFormState> {
  const supabase = await createClient();
  const athleteId = String(formData.get("athlete_id") ?? "");
  const clubId = String(formData.get("club_id") ?? "") || null;

  if (!athleteId) return { error: "Falta el atleta.", success: false };

  const { data: current } = await supabase
    .from("athlete_club")
    .select("id, club_id")
    .eq("athlete_id", athleteId)
    .eq("status", "active")
    .maybeSingle();

  if (current?.club_id === clubId) {
    return { error: null, success: true };
  }

  if (current) {
    const { error: closeError } = await supabase
      .from("athlete_club")
      .update({ status: "ended", ended_at: new Date().toISOString() })
      .eq("id", current.id);
    if (closeError) return { error: `No se pudo actualizar: ${closeError.message}`, success: false };
  }

  if (clubId) {
    const { error: insertError } = await supabase.from("athlete_club").insert({
      athlete_id: athleteId,
      club_id: clubId,
      status: "active",
      started_at: new Date().toISOString(),
    });
    if (insertError) return { error: `No se pudo asignar el club: ${insertError.message}`, success: false };
  }

  revalidatePath(`/perfiles/atleta/${athleteId}/keratos`);
  return { error: null, success: true };
}

export interface CategoryFormState {
  error: string | null;
  success: boolean;
}

/**
 * Guarda categoria/posicion/dorsal del atleta en KERATOS. "Equipo" no es
 * un concepto que el profesional vea ni gestione: core.teams se sigue
 * usando por debajo sin cambios (es donde athlete_team.team_id guarda la
 * relacion, y team.category ya existia sin usar en la UI) — se busca o
 * crea automaticamente por (club, deporte del club, categoria); el
 * deporte se obtiene de core.club_sports y nunca se pide aqui. Igual que
 * con el club, cambiar de categoria cierra la membresia anterior en
 * athlete_team (status='ended') y abre una nueva; si la categoria no
 * cambia, solo se actualizan posicion/dorsal sobre la fila activa.
 */
export async function updateAthleteCategory(
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const athleteId = String(formData.get("athlete_id") ?? "");
  const clubId = String(formData.get("club_id") ?? "") || null;
  const category = String(formData.get("category") ?? "").trim();
  const position = String(formData.get("position") ?? "").trim() || null;
  const dorsalRaw = String(formData.get("dorsal") ?? "").trim();
  const dorsal = dorsalRaw ? Number(dorsalRaw) : null;

  if (!athleteId) return { error: "Falta el atleta.", success: false };
  if (!clubId) return { error: "Asigna primero un club.", success: false };
  if (!category) return { error: "Indica la categoría.", success: false };

  const { data: clubSport } = await supabase
    .from("club_sports")
    .select("sport_id")
    .eq("club_id", clubId)
    .limit(1)
    .maybeSingle();

  if (!clubSport) {
    return {
      error: "Este club no tiene un deporte asignado todavía — asígnalo primero en Clubes.",
      success: false,
    };
  }

  const { data: existingTeam } = await supabase
    .from("teams")
    .select("id")
    .eq("club_id", clubId)
    .eq("sport_id", clubSport.sport_id)
    .eq("category", category)
    .maybeSingle();

  let teamId = existingTeam?.id ?? null;

  if (!teamId) {
    const { data: created, error: createError } = await supabase
      .from("teams")
      .insert({ club_id: clubId, sport_id: clubSport.sport_id, category, name: category })
      .select("id")
      .single();
    if (createError || !created) {
      return { error: `No se pudo crear la categoría: ${createError?.message ?? ""}`, success: false };
    }
    teamId = created.id;
  }

  const { data: current } = await supabase
    .from("athlete_team")
    .select("id, team_id")
    .eq("athlete_id", athleteId)
    .eq("status", "active")
    .maybeSingle();

  if (current && current.team_id === teamId) {
    const { error } = await supabase
      .from("athlete_team")
      .update({ position, dorsal })
      .eq("id", current.id);
    if (error) return { error: `No se pudo guardar: ${error.message}`, success: false };
  } else {
    if (current) {
      const { error: closeError } = await supabase
        .from("athlete_team")
        .update({ status: "ended", ended_at: new Date().toISOString() })
        .eq("id", current.id);
      if (closeError) return { error: `No se pudo actualizar: ${closeError.message}`, success: false };
    }
    const { error: insertError } = await supabase.from("athlete_team").insert({
      athlete_id: athleteId,
      team_id: teamId,
      position,
      dorsal,
      status: "active",
      started_at: new Date().toISOString(),
    });
    if (insertError) {
      return { error: `No se pudo guardar la categoría: ${insertError.message}`, success: false };
    }
  }

  revalidatePath(`/perfiles/atleta/${athleteId}/keratos`);
  return { error: null, success: true };
}
