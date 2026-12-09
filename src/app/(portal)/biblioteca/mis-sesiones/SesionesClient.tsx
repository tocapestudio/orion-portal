"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { ResourceRow } from "@/lib/data/resources";
import type { ResourceStatus } from "@/lib/validation/resourceContent";
import { restoreSession, deleteSessionPermanently } from "./actions";
import { retryOnStaleSession, isStaleSessionResult } from "@/lib/retryOnStaleSession";
import { BooksStackIcon } from "../BibliotecaIcons";
import { ResourceStatusBadge, TrashBadge } from "../ResourceStatusBadge";
import { formatShortDate } from "../resourceVersions";
import { CREATE_ACTION_CLASSES } from "@/lib/ui/buttonStyles";

type FilterValue = "all" | ResourceStatus | "trash";

/** Mismas pestañas que FichasClient (son estados genéricos de
 * core.resources) - "Papelera" es una lista aparte (trashed_at), no un
 * filtro sobre `resources`. */
const STATUS_FILTERS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "draft", label: "Borradores" },
  { value: "ready", label: "Listas" },
  { value: "archived", label: "Archivadas" },
];

function formatCreatedAt(createdAt: string): string {
  return `Creada el ${formatShortDate(createdAt)}`;
}

function SessionCard({ resource }: { resource: ResourceRow }) {
  return (
    <Link
      href={`/biblioteca/mis-sesiones/${resource.id}`}
      className="flex items-start gap-3 rounded-xl border border-orion-navy-100 bg-white p-4 shadow-sm transition hover:border-orion-navy-400 hover:shadow-md"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
        <BooksStackIcon className="h-5 w-5 text-orion-navy-700" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-orion-navy-900">{resource.title}</p>
        <p className="mt-0.5 text-xs text-orion-navy-400">{formatCreatedAt(resource.created_at)}</p>
      </div>
      <ResourceStatusBadge status={resource.status} />
    </Link>
  );
}

function TrashedSessionCard({
  resource,
  onChanged,
}: {
  resource: ResourceRow;
  onChanged: (message: string) => void;
}) {
  const router = useRouter();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [restoring, startRestoring] = useTransition();
  const [deleting, startDeleting] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-3 rounded-xl border border-orion-navy-100 bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
          <BooksStackIcon className="h-5 w-5 text-orion-navy-700" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-orion-navy-900">{resource.title}</p>
          <p className="mt-0.5 text-xs text-orion-navy-400">{formatCreatedAt(resource.created_at)}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <TrashBadge />
          <ResourceStatusBadge status={resource.status} />
        </div>
      </div>

      {confirmingDelete ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-orion-navy-700">¿Eliminar esta sesión definitivamente? No se puede deshacer.</span>
          <button
            type="button"
            disabled={deleting}
            onClick={() =>
              startDeleting(async () => {
                const result = await retryOnStaleSession(deleteSessionPermanently, resource.id);
                if (isStaleSessionResult(result)) {
                  setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                  return;
                }
                if (result.error) {
                  setError(result.error);
                  return;
                }
                onChanged("Sesión eliminada definitivamente.");
                router.refresh();
              })
            }
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {deleting ? "Eliminando…" : "Eliminar definitivamente"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={restoring}
            onClick={() =>
              startRestoring(async () => {
                const result = await retryOnStaleSession(restoreSession, resource.id);
                if (isStaleSessionResult(result)) {
                  setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                  return;
                }
                if (result.error) {
                  setError(result.error);
                  return;
                }
                onChanged("Sesión restaurada.");
                router.refresh();
              })
            }
            className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-semibold text-orion-navy-700 hover:bg-orion-navy-100 disabled:opacity-60"
          >
            {restoring ? "Restaurando…" : "Restaurar"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            Eliminar definitivamente
          </button>
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function SesionesClient({
  resources,
  trashedResources,
}: {
  resources: ResourceRow[];
  trashedResources: ResourceRow[];
}) {
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterValue>("all");

  const visibleResources = useMemo(
    () => (filter === "all" ? resources : resources.filter((r) => r.status === filter)),
    [resources, filter]
  );

  const tabs = [
    ...STATUS_FILTERS,
    { value: "trash" as const, label: `Papelera${trashedResources.length > 0 ? ` (${trashedResources.length})` : ""}` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orion-navy-100 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {tabs.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === f.value
                  ? "bg-orion-navy-700 text-white"
                  : "bg-orion-navy-100 text-orion-navy-600 hover:bg-orion-navy-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {filter !== "trash" && (
          <Link
            href="/biblioteca/mis-sesiones/nueva"
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${CREATE_ACTION_CLASSES}`}
          >
            + Nueva sesión
          </Link>
        )}
      </div>

      {confirmation && <p className="rounded-lg bg-orion-pistachio-100 px-3 py-2 text-sm text-orion-navy-700">{confirmation}</p>}

      {filter === "trash" ? (
        <>
          {trashedResources.length === 0 && (
            <p className="py-8 text-center text-sm text-orion-navy-400">La papelera está vacía.</p>
          )}
          <div className="space-y-3">
            {trashedResources.map((resource) => (
              <TrashedSessionCard key={resource.id} resource={resource} onChanged={setConfirmation} />
            ))}
          </div>
        </>
      ) : (
        <>
          {visibleResources.length === 0 && (
            <p className="py-8 text-center text-sm text-orion-navy-400">
              {resources.length === 0
                ? "Todavía no has creado ninguna sesión propia."
                : "No hay sesiones en este estado."}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleResources.map((resource) => (
              <SessionCard key={resource.id} resource={resource} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
