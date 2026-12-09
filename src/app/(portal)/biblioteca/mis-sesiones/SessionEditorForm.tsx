"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SessionContent } from "@/lib/validation/sessionContent";
import { createSession, updateSession, type SessionFormState } from "./actions";
import { retryOnStaleSession, isStaleSessionResult } from "@/lib/retryOnStaleSession";
import SessionFields, { type SessionGeneralValues } from "./SessionFields";
import SessionBlocks from "./SessionBlocks";
import type { SessionCatalogs } from "./SessionCatalogs";
import { type SessionBlockDraft } from "./sessionForm";

function toGeneralValues(content?: SessionContent): SessionGeneralValues {
  return {
    title: content?.title ?? "",
    description: content?.description ?? "",
    program: content?.program ?? "",
    estimatedDurationMinutes:
      content?.estimatedDurationMinutes != null ? String(content.estimatedDurationMinutes) : "",
    observations: content?.observations ?? "",
  };
}

function toBlockDrafts(content?: SessionContent): SessionBlockDraft[] {
  return content?.blocks.map((b) => ({ id: b.id, name: b.name, elements: b.elements })) ?? [];
}

const initialState: SessionFormState = { error: null, fieldErrors: null, success: false };

/**
 * Formulario único de "constructor de sesión", reutilizado tanto para
 * crear (mis-sesiones/nueva) como para editar (mis-sesiones/[id],
 * dentro de SessionDetailClient) - mismo criterio de reutilización ya
 * aplicado a FichaFields, pero aquí con estado controlado completo
 * (datos generales + árbol de bloques) en vez de <form action={...}>,
 * porque el payload no es una FormData plana.
 */
export default function SessionEditorForm({
  mode,
  resourceId,
  initialContent,
  catalogs,
  onSaved,
  onCancel,
}: {
  mode: "create" | "edit";
  resourceId?: string;
  initialContent?: SessionContent;
  catalogs: SessionCatalogs;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [general, setGeneral] = useState<SessionGeneralValues>(() => toGeneralValues(initialContent));
  const [blocks, setBlocks] = useState<SessionBlockDraft[]>(() => toBlockDrafts(initialContent));
  const [state, setState] = useState<SessionFormState>(initialState);
  const [pending, startPending] = useTransition();

  function handleSubmit() {
    startPending(async () => {
      const values = {
        title: general.title,
        description: general.description,
        program: general.program as SessionContent["program"] | "",
        estimatedDurationMinutes:
          general.estimatedDurationMinutes === "" ? null : Number(general.estimatedDurationMinutes),
        observations: general.observations,
        blocks,
      };

      const result =
        mode === "create"
          ? await retryOnStaleSession(createSession, values)
          : await retryOnStaleSession(updateSession, resourceId as string, values);

      if (isStaleSessionResult(result)) {
        // Fallo transitorio de renovacion de sesion, ya reintentado una vez
        // sin exito (ver retryOnStaleSession) - se trata como un error mas,
        // nunca como un guardado exitoso.
        setState({ error: "No se pudo verificar tu sesión. Vuelve a intentarlo.", fieldErrors: null, success: false });
        return;
      }
      setState(result);

      if (result.success) {
        if (mode === "create" && result.resourceId) {
          router.push(`/biblioteca/mis-sesiones/${result.resourceId}`);
        } else {
          onSaved?.();
        }
      }
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-orion-navy-200 bg-orion-navy-100/40 p-4">
      <div className="space-y-3">
        <p className="text-sm font-medium text-orion-navy-700">Datos generales</p>
        <SessionFields values={general} onChange={setGeneral} fieldErrors={state.fieldErrors} />
      </div>

      <SessionBlocks blocks={blocks} onChange={setBlocks} catalogs={catalogs} />

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={handleSubmit}
          className="rounded-lg bg-orion-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Guardando…" : mode === "create" ? "Guardar borrador" : "Guardar cambios"}
        </button>
        {mode === "edit" && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-medium text-orion-navy-700"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
