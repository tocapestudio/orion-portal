import { getMyExercises } from "@/lib/data/library";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ActivityIcon } from "../BibliotecaIcons";
import ExercisesClient from "./ExercisesClient";
import { PageTitle } from "@/components/ui/Typography";

export default async function MisEjerciciosPage() {
  const exercises = await getMyExercises();

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        <div className="flex items-start gap-3">
          <ActivityIcon className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <PageTitle>Mis ejercicios</PageTitle>
            <p className="text-sm text-orion-navy-500">Ejercicios diseñados y guardados</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <ExercisesClient exercises={exercises} />
      </div>
    </SecondaryScreenShell>
  );
}
