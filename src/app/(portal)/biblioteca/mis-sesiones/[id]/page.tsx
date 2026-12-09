import { notFound } from "next/navigation";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { getResourceWithCurrentVersion, getResourceVersions, getMyResources, getOfficialResources } from "@/lib/data/resources";
import { resolveSessionContent } from "@/lib/validation/sessionContent";
import { isEditableResourceStatus } from "@/lib/validation/resourceContent";
import { getCurrentUser } from "@/lib/auth/session";
import { getModalities } from "@/lib/data/visualLab";
import { getActivityCatalogForSessionPicker, getEvaluationTemplates } from "@/lib/data/library";
import SessionDetailClient, { ReadOnlyView } from "./SessionDetailClient";
import { ResourceStatusBadge, TrashBadge } from "../../ResourceStatusBadge";
import VersionHistorySection from "./VersionHistorySection";

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [result, currentUser, modalities, activities, evaluations, myFichas, officialFichas] = await Promise.all([
    getResourceWithCurrentVersion(id),
    getCurrentUser(),
    getModalities(),
    getActivityCatalogForSessionPicker(),
    getEvaluationTemplates(),
    getMyResources("ficha"),
    getOfficialResources("ficha"),
  ]);
  if (!result) notFound();

  const { resource, version } = result;
  const content = version ? resolveSessionContent(version.content) : null;
  const status = resource.status as "draft" | "ready" | "archived";
  const isOwnAndNotTrashed = resource.owner_id === currentUser?.id && resource.trashed_at === null;

  // Mismo criterio que mis-fichas/[id]/page.tsx: canManage cubre
  // draft/ready/archived (gestión no destructiva), canEditOrRecover es
  // más estricto (solo draft/ready, porque create_resource_version
  // rechaza 'archived').
  const canManage = isOwnAndNotTrashed;
  const canEditOrRecover = isOwnAndNotTrashed && isEditableResourceStatus(status);

  const versions = content ? await getResourceVersions(resource.id) : [];
  const catalogs = { modalities, activities, evaluations, fichas: { own: myFichas, official: officialFichas } };

  return (
    <SecondaryScreenShell fallbackHref="/biblioteca/mis-sesiones">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-lg font-semibold text-orion-navy-900">{resource.title}</h1>
          <div className="flex shrink-0 gap-2">
            {resource.trashed_at !== null && <TrashBadge />}
            <ResourceStatusBadge status={resource.status} />
          </div>
        </div>

        {!content ? (
          <p className="rounded-xl border border-dashed border-orion-navy-200 bg-white p-6 text-sm text-orion-navy-600">
            Esta sesión todavía no tiene una versión con contenido válido.
          </p>
        ) : (
          <>
            {canManage ? (
              <SessionDetailClient resourceId={resource.id} status={status} content={content} catalogs={catalogs} />
            ) : (
              <ReadOnlyView content={content} catalogs={catalogs} />
            )}
            <VersionHistorySection
              resourceId={resource.id}
              versions={versions}
              currentVersionId={resource.current_version_id}
              catalogs={catalogs}
              canRecover={canEditOrRecover}
            />
          </>
        )}
      </div>
    </SecondaryScreenShell>
  );
}
