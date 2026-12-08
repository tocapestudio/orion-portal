import { getMyExercises } from "@/lib/data/library";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ActivityIcon } from "../BibliotecaIcons";
import ExercisesClient from "./ExercisesClient";

export default async function MisEjerciciosPage() {
  const exercises = await getMyExercises();

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        <div className="flex items-center gap-3">
          <ActivityIcon className="h-7 w-7 text-orion-navy-700" />
          <div>
            <h1 className="text-3xl font-bold text-orion-navy-900">Mis ejercicios</h1>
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
