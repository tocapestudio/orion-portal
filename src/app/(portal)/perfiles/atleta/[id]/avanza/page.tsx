import { getAthleteById } from "@/lib/data/athletes";
import { getWorkProfile } from "@/lib/data/workProfile";
import { getCurrentUser } from "@/lib/auth/session";
import ProfessionalDataCard from "./ProfessionalDataCard";

export default async function AvanzaTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const athlete = await getAthleteById(id);
  if (!athlete) return null;

  // Datos profesionales (AVANZA): admin/profesional pueden gestionar; el
  // propio atleta solo puede consultar; coach/researcher no ven la tarjeta.
  // La proteccion real es el RLS de core.athlete_work_profile — esto solo
  // evita mostrar controles que fallarian igualmente al intentar usarlos.
  // No se filtra por estado de la participacion (activa/completada/
  // interrumpida) - la ficha profesional es independiente de ese estado.
  const currentUser = await getCurrentUser();
  const roles = currentUser?.roles ?? [];
  const isSelfAthlete = Boolean(currentUser && athlete.user_id === currentUser.id);
  const canEditWorkProfile = roles.includes("admin") || roles.includes("professional");
  const canViewWorkProfile = canEditWorkProfile || isSelfAthlete;

  if (!canViewWorkProfile) return null;

  const workProfile = await getWorkProfile(id);

  return (
    <ProfessionalDataCard athleteId={id} workProfile={workProfile} canEdit={canEditWorkProfile} />
  );
}
