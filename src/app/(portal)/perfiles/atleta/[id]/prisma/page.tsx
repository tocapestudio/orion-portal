import { getAthleteById } from "@/lib/data/athletes";
import {
  getPrismaProfile,
  getPrismaGuardians,
  getPrismaGuardianNotes,
  getPrismaProfessionalNotes,
} from "@/lib/data/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import PrismaChildInfoCard from "./PrismaChildInfoCard";
import PrismaGuardiansCard from "./PrismaGuardiansCard";
import PrismaSchoolCard from "./PrismaSchoolCard";
import PrismaReferralCard from "./PrismaReferralCard";
import PrismaTherapyPlanCard from "./PrismaTherapyPlanCard";
import PrismaObservationsCard from "./PrismaObservationsCard";

export default async function PrismaTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const athlete = await getAthleteById(id);
  if (!athlete) return null;

  // PRISMA: esta ficha solo la ven profesional/admin (no existe policy de
  // self-athlete sobre core.athletes para un niño de PRISMA) - no se filtra
  // por estado de la participacion (activa/completada/interrumpida), la
  // ficha es independiente de ese estado.
  const currentUser = await getCurrentUser();
  const roles = currentUser?.roles ?? [];
  const canManagePrisma = roles.includes("admin") || roles.includes("professional");

  if (!canManagePrisma) return null;

  const [prismaProfile, prismaGuardians, prismaGuardianNotes, prismaProfessionalNotes] =
    await Promise.all([
      getPrismaProfile(id),
      getPrismaGuardians(id),
      getPrismaGuardianNotes(id),
      getPrismaProfessionalNotes(id),
    ]);

  return (
    <div className="space-y-6">
      <PrismaChildInfoCard athleteId={id} profile={prismaProfile} />
      <PrismaGuardiansCard athleteId={id} guardians={prismaGuardians} />
      <PrismaSchoolCard athleteId={id} profile={prismaProfile} />
      <PrismaReferralCard athleteId={id} profile={prismaProfile} />
      <PrismaTherapyPlanCard athleteId={id} profile={prismaProfile} />
      <PrismaObservationsCard
        athleteId={id}
        guardianNotes={prismaGuardianNotes}
        professionalNotes={prismaProfessionalNotes}
      />
    </div>
  );
}
