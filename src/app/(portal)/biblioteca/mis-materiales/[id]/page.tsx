import { notFound } from "next/navigation";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { getMaterialById, getSignedMaterialImageUrls } from "@/lib/data/physicalMaterials";
import MaterialDetailClient from "./MaterialDetailClient";
import { DetailTitle } from "@/components/ui/Typography";

export default async function MaterialDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const material = await getMaterialById(id);
  if (!material) notFound();

  const signedUrlByPath = material.image_path
    ? await getSignedMaterialImageUrls([material.image_path])
    : new Map<string, string>();
  const imageUrl = material.image_path ? signedUrlByPath.get(material.image_path) ?? null : null;

  return (
    <SecondaryScreenShell fallbackHref="/biblioteca/mis-materiales">
      <div className="mx-auto max-w-2xl space-y-4">
        <DetailTitle as="h1">{material.name}</DetailTitle>
        <MaterialDetailClient material={material} imageUrl={imageUrl} />
      </div>
    </SecondaryScreenShell>
  );
}
