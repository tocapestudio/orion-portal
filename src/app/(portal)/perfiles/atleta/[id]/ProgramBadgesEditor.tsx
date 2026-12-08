"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Athlete } from "@/lib/data/athletes";
import type { Program, ProgramParticipation } from "@/lib/data/programs";
import { useCloseOnSuccess } from "@/lib/useCloseOnSuccess";
import { PROGRAM_DESCRIPTIONS, PROGRAM_VISUAL, PROGRAM_VISUAL_FALLBACK } from "@/lib/programMeta";
import { updateAthleteGeneral, type GeneralFormState } from "./general/actions";
import {
  enrollAthleteInProgram,
  endAthleteProgramParticipation,
  type ProgramParticipationOutcome,
} from "./programParticipationActions";

const initialState: GeneralFormState = { error: null, success: false };

const OUTCOME_LABEL: Record<ProgramParticipationOutcome, string> = {
  completed: "Completado",
  withdrawn: "Interrumpido",
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

/**
 * Modal de finalización en 2 pasos (Fase 2B) - mismo recipiente visual
 * que el resto de modales del proyecto (fixed inset-0 z-50 bg-black/40 +
 * tarjeta blanca - QrModal.tsx, GoalCard.tsx, etc. - no existe un
 * componente Modal compartido en todo el proyecto, cada pantalla define
 * el suyo, así que se sigue el mismo patrón aquí en vez de introducir
 * uno nuevo).
 *
 * Paso 1: elegir completado/interrumpido + motivo opcional. Paso 2:
 * resumen + aviso explícito + confirmación final. No se cierra hasta
 * que la acción responde con éxito - un error mantiene el modal abierto
 * en el paso 2, mostrando el mensaje.
 */
function FinalizeModal({
  programLabel,
  participationId,
  onClose,
  onSuccess,
}: {
  programLabel: string;
  participationId: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [outcome, setOutcome] = useState<ProgramParticipationOutcome | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (!outcome) return;
    setError(null);
    startTransition(async () => {
      const res = await endAthleteProgramParticipation(participationId, outcome, reason);
      if (res.error) {
        setError(res.error);
        return;
      }
      onSuccess();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => !pending && onClose()}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {step === 1 ? (
          <>
            <p className="text-sm font-semibold text-orion-navy-900">
              Finalizar participación en {programLabel}
            </p>
            <div className="mt-3 space-y-2">
              <label className="flex items-center gap-2 text-sm text-orion-navy-800">
                <input
                  type="radio"
                  name="outcome"
                  checked={outcome === "completed"}
                  onChange={() => setOutcome("completed")}
                  className="h-3.5 w-3.5 text-orion-navy-700 focus:ring-orion-navy-400"
                />
                Completado
              </label>
              <label className="flex items-center gap-2 text-sm text-orion-navy-800">
                <input
                  type="radio"
                  name="outcome"
                  checked={outcome === "withdrawn"}
                  onChange={() => setOutcome("withdrawn")}
                  className="h-3.5 w-3.5 text-orion-navy-700 focus:ring-orion-navy-400"
                />
                Interrumpido
              </label>
            </div>
            <label className="mt-3 block text-xs font-medium text-orion-navy-600">
              Motivo (opcional)
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-lg border border-orion-navy-200 px-2 py-1.5 text-sm text-orion-navy-900"
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-semibold text-orion-navy-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!outcome}
                onClick={() => setStep(2)}
                className="rounded-lg bg-orion-navy-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                Continuar
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-orion-navy-900">
              ¿Confirmas que quieres marcar la participación en {programLabel} como{" "}
              {outcome ? OUTCOME_LABEL[outcome].toLowerCase() : ""}?
            </p>
            {reason.trim() && (
              <p className="mt-2 text-xs text-orion-navy-500">Motivo: {reason.trim()}</p>
            )}
            <p className="mt-3 text-xs text-orion-navy-600">
              Se conservarán todos los datos, evaluaciones y sesiones de esta persona. Esta acción
              no elimina su historial.
            </p>
            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={pending}
                className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-semibold text-orion-navy-700 disabled:opacity-60"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={pending}
                className="rounded-lg bg-orion-navy-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {pending ? "Finalizando…" : "Confirmar finalización"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Distintivos de programa en la cabecera del perfil (visible en TODAS
 * las pestañas, no solo General) + edicion in-situ, SIN duplicar el
 * formulario de Datos Personales: reutiliza exactamente la misma accion
 * de guardado (updateAthleteGeneral) que ya sincroniza
 * core.athlete_programs - mismo name="programs" en los checkboxes, mismo
 * modelo muchos-a-muchos. Como esa accion actualiza TODOS los campos de
 * Datos Personales a la vez (no solo programas), se reenvian los demas
 * campos actuales del atleta como inputs ocultos para no borrarlos al
 * guardar solo el programa desde aqui.
 *
 * El campo "Programa" ya NO vive en GeneralForm.tsx (se retiro de la
 * cuadricula de Datos Personales) - este es el UNICO sitio donde se
 * edita ahora.
 *
 * Fase 2B: el modo edición distingue 3 situaciones por programa, usando
 * `participations` (historial completo, no solo `programIds` activos):
 *   A. Participación activa -> checkbox marcado+deshabilitado (ya
 *      existía) + botón "Finalizar" (nuevo, abre FinalizeModal).
 *   B. Con historial pero sin fila activa -> ya NO es un checkbox: se
 *      muestra la última participación (estado + fecha) + botón
 *      "Reincorporar" (llama a enrollAthleteInProgram, misma Server
 *      Action de la Fase 2A - alta nueva, nunca reactiva la anterior).
 *   C. Sin ninguna participación nunca -> checkbox normal, sin cambios.
 * La insignia (badge) de la cabecera en modo NO-edición sigue mostrando
 * solo los programas activos, sin cambios - el historial solo es
 * visible al entrar en modo edición.
 */
export default function ProgramBadgesEditor({
  athleteId,
  athlete,
  programs,
  programIds,
  participations,
}: {
  athleteId: string;
  athlete: Athlete;
  /** Catalogo completo (PRISMA/KERATOS/AVANZA), para listar las opciones
   * del selector - nunca para limitar lo que ya tiene el atleta. */
  programs: Program[];
  programIds: string[];
  /** Historial COMPLETO (cualquier estado) - Fase 2B. */
  participations: ProgramParticipation[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateAthleteGeneral, initialState);
  const [editing, setEditing] = useState(false);
  const [finalizing, setFinalizing] = useState<{ programId: string; participationId: string } | null>(
    null
  );
  const [reincorporatingId, setReincorporatingId] = useState<string | null>(null);
  const [reincorporateError, setReincorporateError] = useState<string | null>(null);
  const [, startReincorporateTransition] = useTransition();

  useCloseOnSuccess(state, () => setEditing(false));

  const athletePrograms = programs.filter((p) => programIds.includes(p.id));

  function participationsFor(programId: string) {
    return participations.filter((p) => p.programId === programId);
  }

  function handleReincorporate(programId: string) {
    setReincorporateError(null);
    setReincorporatingId(programId);
    startReincorporateTransition(async () => {
      const res = await enrollAthleteInProgram(athleteId, programId);
      setReincorporatingId(null);
      if (res.error) {
        setReincorporateError(res.error);
        return;
      }
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <div className="flex shrink-0 flex-wrap items-center gap-1">
        {athletePrograms.map((p) => (
          <span
            key={p.id}
            title={p.description ?? PROGRAM_DESCRIPTIONS[p.id] ?? p.label}
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
              (PROGRAM_VISUAL[p.id] ?? PROGRAM_VISUAL_FALLBACK).badge
            }`}
          >
            {p.label}
          </span>
        ))}
        <button
          type="button"
          onClick={() => setEditing(true)}
          title="Editar programa"
          aria-label="Editar programa"
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-orion-navy-400 hover:bg-orion-navy-100 hover:text-orion-navy-700"
        >
          <PencilIcon className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <>
      <form action={formAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="athlete_id" value={athleteId} />
        <input type="hidden" name="full_name" value={athlete.full_name} />
        <input type="hidden" name="birth_date" value={athlete.birth_date ?? ""} />
        <input type="hidden" name="gender" value={athlete.gender ?? ""} />
        <input type="hidden" name="dominant_hand" value={athlete.dominant_hand ?? ""} />
        <input type="hidden" name="dominant_foot" value={athlete.dominant_foot ?? ""} />
        <input type="hidden" name="email" value={athlete.email ?? ""} />
        <input type="hidden" name="phone" value={athlete.phone ?? ""} />
        <input type="hidden" name="notes" value={athlete.notes ?? ""} />

        <div className="flex flex-wrap items-center gap-2.5">
          {programs.map((p) => {
            const isActive = programIds.includes(p.id);
            const progParticipations = participationsFor(p.id);
            const activeParticipation = progParticipations.find((part) => part.status === "active");
            const lastHistorical = !activeParticipation
              ? progParticipations.filter((part) => part.status !== "active").at(-1)
              : undefined;

            // Caso A: participación activa - checkbox marcado+bloqueado + "Finalizar".
            if (isActive && activeParticipation) {
              return (
                <div key={p.id} className="flex items-center gap-1 text-xs text-orion-navy-400">
                  <label
                    className="flex items-center gap-1"
                    title="Participación activa - usa «Finalizar» para cerrarla"
                  >
                    <input
                      type="checkbox"
                      name="programs"
                      value={p.id}
                      defaultChecked
                      disabled
                      className="h-3.5 w-3.5 rounded border-orion-navy-300 text-orion-navy-700 disabled:cursor-not-allowed"
                    />
                    {p.label}
                  </label>
                  <button
                    type="button"
                    onClick={() => setFinalizing({ programId: p.id, participationId: activeParticipation.id })}
                    className="rounded border border-orion-navy-200 px-1.5 py-0.5 text-[10px] font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
                  >
                    Finalizar
                  </button>
                </div>
              );
            }

            // Caso B: con historial, sin fila activa - "Reincorporar".
            if (lastHistorical) {
              return (
                <div key={p.id} className="flex items-center gap-1.5 text-xs text-orion-navy-600">
                  <span>{p.label}</span>
                  <span className="text-orion-navy-400">
                    · {OUTCOME_LABEL[lastHistorical.status as ProgramParticipationOutcome]}
                    {lastHistorical.endedAt ? ` ${formatShortDate(lastHistorical.endedAt)}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleReincorporate(p.id)}
                    disabled={reincorporatingId === p.id}
                    className="rounded border border-orion-navy-200 px-1.5 py-0.5 text-[10px] font-semibold text-orion-navy-700 hover:bg-orion-navy-100 disabled:opacity-60"
                  >
                    {reincorporatingId === p.id ? "Reincorporando…" : "Reincorporar"}
                  </button>
                </div>
              );
            }

            // Caso C: sin ninguna participación - checkbox normal.
            return (
              <label key={p.id} className="flex items-center gap-1 text-xs text-orion-navy-800">
                <input
                  type="checkbox"
                  name="programs"
                  value={p.id}
                  defaultChecked={false}
                  className="h-3.5 w-3.5 rounded border-orion-navy-300 text-orion-navy-700 focus:ring-orion-navy-400"
                />
                {p.label}
              </label>
            );
          })}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-orion-navy-700 px-2 py-0.5 text-[11px] font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded border border-orion-navy-200 px-2 py-0.5 text-[11px] font-medium text-orion-navy-700"
        >
          Cancelar
        </button>
        <p className="w-full text-[11px] text-orion-navy-400">
          Las participaciones activas no se pueden desmarcar aquí — usa «Finalizar» para cerrarlas.
        </p>
        {state.error && <p className="w-full text-[11px] text-red-600">{state.error}</p>}
        {reincorporateError && <p className="w-full text-[11px] text-red-600">{reincorporateError}</p>}
      </form>

      {finalizing && (
        <FinalizeModal
          programLabel={programs.find((p) => p.id === finalizing.programId)?.label ?? finalizing.programId}
          participationId={finalizing.participationId}
          onClose={() => setFinalizing(null)}
          onSuccess={() => {
            setFinalizing(null);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
