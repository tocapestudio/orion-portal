import { getAthleteById } from "@/lib/data/athletes";
import { getAthleteProgramIds } from "@/lib/data/programs";
import { getAthleteBoard } from "@/lib/data/perfil";
import GeneralForm from "./GeneralForm";
import VisualPerformanceSummary from "./VisualPerformanceSummary";
import BoardSection from "./BoardSection";

export default async function GeneralTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [athlete, programIds, board] = await Promise.all([
    getAthleteById(id),
    getAthleteProgramIds(id),
    getAthleteBoard(id),
  ]);

  if (!athlete) return null;

  return (
    // Cuadricula UNICA de 2 columnas: izquierda = Datos Personales +
    // Tablon apilados (filas 1-2, `auto` segun su propio contenido);
    // derecha = Rendimiento Visual con row-span-2, asi su altura
    // resuelta por align-items:stretch (por defecto en CSS Grid) es
    // exactamente la suma de esas 2 filas - si el Tablon crece, la
    // tarjeta de Rendimiento Visual crece con el. En movil (`<lg`) el
    // grid colapsa a 1 columna y el orden visual depende de `order-*`:
    // Datos Personales, Rendimiento Visual, Tablon.
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr] lg:grid-rows-[auto_auto]">
      <div className="order-1 lg:order-none lg:col-start-1 lg:row-start-1">
        <GeneralForm athlete={athlete} programIds={programIds} />
      </div>

      <div className="order-2 flex min-h-0 flex-col rounded-xl border border-orion-navy-100 bg-white p-5 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-2">
        <p className="mb-2 shrink-0 text-xs font-semibold uppercase tracking-wide text-orion-navy-500">
          Rendimiento visual
        </p>
        <div className="min-h-0 flex-1">
          <VisualPerformanceSummary athleteId={id} />
        </div>
      </div>

      <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
        <BoardSection athleteId={id} board={board} />
      </div>
    </div>
  );
}
