import { getMyMaterials, getSignedMaterialImageUrls } from "@/lib/data/physicalMaterials";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ToolboxIcon } from "../BibliotecaIcons";
import MisMaterialesClient from "./MisMaterialesClient";
import { PageTitle } from "@/components/ui/Typography";

export default async function MisMaterialesPage() {
  const materials = await getMyMaterials();
  const imagePaths = materials.map((m) => m.image_path).filter((p): p is string => Boolean(p));
  const signedUrlByPath = await getSignedMaterialImageUrls(imagePaths);

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        <div className="flex items-start gap-3">
          <ToolboxIcon className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <PageTitle>Mis materiales</PageTitle>
            <p className="text-sm text-orion-navy-500">Inventario físico real de tu consulta</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-4xl space-y-4">
        <MisMaterialesClient materials={materials} imageUrls={Object.fromEntries(signedUrlByPath)} />
      </div>
    </SecondaryScreenShell>
  );
}
