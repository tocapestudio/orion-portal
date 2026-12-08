import { getMyClubForAthlete } from "@/lib/data/athletes";
import { getAthleteClubTeam } from "@/lib/data/perfil";
import { getClubs, getTeamCategoriesByClub } from "@/lib/data/clubs";
import SportsDataSection from "./SportsDataSection";

export default async function KeratosTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [club, team, clubs] = await Promise.all([
    getMyClubForAthlete(id),
    getAthleteClubTeam(id),
    getClubs(),
  ]);

  const currentClubId = club?.club_id ?? null;
  const categories = currentClubId ? await getTeamCategoriesByClub(currentClubId) : [];

  return (
    <SportsDataSection
      athleteId={id}
      currentClubId={currentClubId}
      currentClubName={club ? (club.clubs as { name: string } | null)?.name ?? null : null}
      clubs={clubs}
      currentCategory={
        team ? (team.teams as { category: string | null } | null)?.category ?? null : null
      }
      currentPosition={team?.position ?? null}
      currentDorsal={team?.dorsal ?? null}
      categories={categories}
    />
  );
}
