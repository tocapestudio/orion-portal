import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { getModalities } from "@/lib/data/visualLab";
import { getActivityCatalogForSessionPicker, getEvaluationTemplates } from "@/lib/data/library";
import { getMyResources, getOfficialResources } from "@/lib/data/resources";
import SessionEditorForm from "../SessionEditorForm";

export default async function NuevaSesionPage() {
  const [modalities, activities, evaluations, myFichas, officialFichas] = await Promise.all([
    getModalities(),
    getActivityCatalogForSessionPicker(),
    getEvaluationTemplates(),
    getMyResources("ficha"),
    getOfficialResources("ficha"),
  ]);

  return (
    <SecondaryScreenShell fallbackHref="/biblioteca/mis-sesiones">
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-lg font-semibold text-orion-navy-900">Nueva sesión</h1>
        <SessionEditorForm
          mode="create"
          catalogs={{ modalities, activities, evaluations, fichas: { own: myFichas, official: officialFichas } }}
        />
      </div>
    </SecondaryScreenShell>
  );
}
