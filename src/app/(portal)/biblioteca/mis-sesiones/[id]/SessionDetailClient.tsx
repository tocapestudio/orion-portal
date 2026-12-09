"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { SessionContent } from "@/lib/validation/sessionContent";
import { markSessionReady, archiveSession, unarchiveSession, trashSession, duplicateSessionRetryable } from "../actions";
import { retryOnStaleSession, isStaleSessionResult } from "@/lib/retryOnStaleSession";
import SessionEditorForm from "../SessionEditorForm";
import { ELEMENT_TYPE_LABELS } from "../SessionBlocks";
import { resolveElementLabel } from "../resolveElementLabel";
import type { SessionCatalogs } from "../SessionCatalogs";

export function ReadOnlyView({ content, catalogs }: { content: SessionContent; catalogs: SessionCatalogs }) {
  return (
    <div className="space-y-4 rounded-xl border border-orion-navy-100 bg-white p-5">
      <section className="grid grid-cols-2 gap-3 text-sm">
        {content.program && (
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">Programa</h2>
            <p className="mt-1 text-orion-navy-800">{content.program}</p>
          </div>
        )}
        {content.estimatedDurationMinutes != null && (
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">Duración estimada</h2>
            <p className="mt-1 text-orion-navy-800">{content.estimatedDurationMinutes} min</p>
          </div>
        )}
      </section>

      {content.description && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">Descripción</h2>
          <p className="mt-1 text-sm text-orion-navy-800">{content.description}</p>
        </section>
      )}

      {content.observations && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">Observaciones</h2>
          <p className="mt-1 text-sm text-orion-navy-800">{content.observations}</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">Bloques</h2>
        {content.blocks.length === 0 && (
          <p className="text-sm text-orion-navy-400">Esta sesión todavía no tiene bloques.</p>
        )}
        {content.blocks.map((block, index) => (
          <div key={block.id} className="rounded-lg border border-orion-navy-100 p-3">
            <p className="text-sm font-semibold text-orion-navy-900">
              {index + 1}. {block.name}
            </p>
            <div className="mt-2 space-y-2">
              {block.elements.map((element) => (
                <div key={element.id} className="rounded-lg bg-orion-navy-100/40 p-2 text-sm">
                  <p className="text-xs uppercase tracking-wide text-orion-navy-400">
                    {ELEMENT_TYPE_LABELS[element.type]}
                  </p>
                  <p className="font-medium text-orion-navy-900">{resolveElementLabel(element, catalogs)}</p>
                  <p className="mt-0.5 text-xs text-orion-navy-500">
                    {[
                      element.config.durationSeconds != null ? `${element.config.durationSeconds}s` : null,
                      element.config.reps != null ? `${element.config.reps} reps` : null,
                      element.config.series != null ? `${element.config.series} series` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Sin configuración específica"}
                  </p>
                  {element.note && <p className="mt-1 whitespace-pre-wrap text-orion-navy-700">{element.note}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function MarkReadyAction({ resourceId, onReady }: { resourceId: string; onReady: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [marking, startMarking] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-orion-navy-700">¿Marcar esta sesión como lista?</span>
        <button
          type="button"
          disabled={marking}
          onClick={() =>
            startMarking(async () => {
              const result = await retryOnStaleSession(markSessionReady, resourceId);
              if (isStaleSessionResult(result)) {
                setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                return;
              }
              if (result.error) {
                setError(result.error);
                return;
              }
              setConfirming(false);
              onReady();
            })
          }
          className="rounded-lg bg-orion-navy-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {marking ? "Marcando…" : "Confirmar"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700"
        >
          Cancelar
        </button>
        {error && <p className="w-full text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
    >
      Marcar como lista
    </button>
  );
}

function ArchiveAction({ resourceId, onArchived }: { resourceId: string; onArchived: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [archiving, startArchiving] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-orion-navy-700">¿Archivar esta sesión?</span>
        <button
          type="button"
          disabled={archiving}
          onClick={() =>
            startArchiving(async () => {
              const result = await retryOnStaleSession(archiveSession, resourceId);
              if (isStaleSessionResult(result)) {
                setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                return;
              }
              if (result.error) {
                setError(result.error);
                return;
              }
              setConfirming(false);
              onArchived();
            })
          }
          className="rounded-lg bg-orion-navy-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
        >
          {archiving ? "Archivando…" : "Confirmar"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700"
        >
          Cancelar
        </button>
        {error && <p className="w-full text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
    >
      Archivar
    </button>
  );
}

/** Desarchivar (archived -> ready) es simétrico a restaurar desde la
 * papelera - un solo clic, sin confirmación, mismo criterio que
 * UnarchiveAction en FichaDetailClient.tsx. */
function UnarchiveAction({ resourceId, onUnarchived }: { resourceId: string; onUnarchived: () => void }) {
  const [restoring, startRestoring] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={restoring}
        onClick={() =>
          startRestoring(async () => {
            const result = await retryOnStaleSession(unarchiveSession, resourceId);
            if (isStaleSessionResult(result)) {
              setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
              return;
            }
            if (result.error) {
              setError(result.error);
              return;
            }
            onUnarchived();
          })
        }
        className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100 disabled:opacity-60"
      >
        {restoring ? "Restaurando…" : "Restaurar"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

/** Crea una copia independiente (nuevo resource_id, mismas
 * referencias) y navega directamente a ella - mismo criterio que
 * createSession: el profesional continúa trabajando sobre la copia, no
 * sobre la original. */
function DuplicateAction({ resourceId }: { resourceId: string }) {
  const router = useRouter();
  const [duplicating, startDuplicating] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={duplicating}
        onClick={() =>
          startDuplicating(async () => {
            const result = await retryOnStaleSession(duplicateSessionRetryable, resourceId);
            if (isStaleSessionResult(result)) {
              setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
              return;
            }
            if (result.error || !result.resourceId) {
              setError(result.error ?? "No se pudo duplicar la sesión.");
              return;
            }
            router.push(`/biblioteca/mis-sesiones/${result.resourceId}`);
          })
        }
        className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100 disabled:opacity-60"
      >
        {duplicating ? "Duplicando…" : "Duplicar"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

/**
 * Vista + acciones de una sesión propia en 'draft', 'ready' o
 * 'archived' - mismo criterio que FichaDetailClient: para recursos
 * ajenos/oficiales o en la papelera, [id]/page.tsx renderiza
 * ReadOnlyView directamente, sin ninguna acción.
 */
export default function SessionDetailClient({
  resourceId,
  status,
  content,
  catalogs,
}: {
  resourceId: string;
  status: "draft" | "ready" | "archived";
  content: SessionContent;
  catalogs: SessionCatalogs;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [trashing, startTrashing] = useTransition();
  const [trashError, setTrashError] = useState<string | null>(null);

  // router.refresh() tras cada mutación: estas acciones se llaman como
  // funciones planas (vía startTransition), no a través de un <form
  // action={...}> ligado a useActionState - revalidatePath() en el
  // servidor no repinta por sí solo el árbol de Server Components ya
  // montado (el badge de estado en page.tsx). router.refresh() fuerza a
  // Next.js a re-ejecutar los Server Components de esta ruta con datos
  // frescos, sin perder el estado local de este componente (editing,
  // confirmation...).
  if (editing) {
    return (
      <SessionEditorForm
        mode="edit"
        resourceId={resourceId}
        initialContent={content}
        catalogs={catalogs}
        onSaved={() => {
          setEditing(false);
          setConfirmation("Cambios guardados.");
          router.refresh();
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {confirmation && <p className="rounded-lg bg-orion-pistachio-100 px-3 py-2 text-sm text-orion-navy-700">{confirmation}</p>}
      <ReadOnlyView content={content} catalogs={catalogs} />
      <div className="flex flex-wrap items-center gap-3">
        {status !== "archived" && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
          >
            Editar
          </button>
        )}
        {status === "draft" && (
          <MarkReadyAction
            resourceId={resourceId}
            onReady={() => {
              setConfirmation("Sesión marcada como lista.");
              router.refresh();
            }}
          />
        )}
        {status === "ready" && (
          <ArchiveAction
            resourceId={resourceId}
            onArchived={() => {
              setConfirmation("Sesión archivada.");
              router.refresh();
            }}
          />
        )}
        {status === "archived" && (
          <UnarchiveAction
            resourceId={resourceId}
            onUnarchived={() => {
              setConfirmation("Sesión restaurada a lista.");
              router.refresh();
            }}
          />
        )}
        <DuplicateAction resourceId={resourceId} />
        <button
          type="button"
          disabled={trashing}
          onClick={() =>
            startTrashing(async () => {
              const result = await retryOnStaleSession(trashSession, resourceId);
              if (isStaleSessionResult(result)) {
                setTrashError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                return;
              }
              if (result.error) {
                setTrashError(result.error);
                return;
              }
              setConfirmation("Sesión enviada a la papelera.");
              router.refresh();
            })
          }
          className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-500 hover:bg-orion-navy-100 disabled:opacity-60"
        >
          {trashing ? "Enviando…" : "Enviar a papelera"}
        </button>
      </div>
      {trashError && <p className="text-xs text-red-600">{trashError}</p>}
    </div>
  );
}
