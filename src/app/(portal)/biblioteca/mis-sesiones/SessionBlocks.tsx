"use client";

import { useState } from "react";
import type { SessionElement, SessionElementType } from "@/lib/validation/sessionContent";
import type { SessionCatalogs } from "./SessionCatalogs";
import {
  type SessionBlockDraft,
  addBlock,
  removeBlockAt,
  updateBlockName,
  moveBlock,
  addElement,
  removeElementAt,
  updateElementAt,
  moveElement,
} from "./sessionForm";

export const ELEMENT_TYPE_LABELS: Record<SessionElementType, string> = {
  digital_exercise: "Ejercicio digital (ORION Play/React/Tools)",
  evaluation: "Evaluación/protocolo",
  resource_reference: "Ficha de Biblioteca",
  physical_material: "Material físico",
};

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-orion-navy-500">
      {label}
      <input
        type="number"
        min={0}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className="w-full rounded-lg border border-orion-navy-200 px-2 py-1 text-sm"
      />
    </label>
  );
}

function ReorderButtons({
  onUp,
  onDown,
  onRemove,
  removeLabel,
}: {
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <button
        type="button"
        onClick={onUp}
        aria-label="Subir"
        className="rounded-lg border border-orion-navy-200 px-2 py-1 text-xs text-orion-navy-600 hover:bg-orion-navy-100"
      >
        ↑
      </button>
      <button
        type="button"
        onClick={onDown}
        aria-label="Bajar"
        className="rounded-lg border border-orion-navy-200 px-2 py-1 text-xs text-orion-navy-600 hover:bg-orion-navy-100"
      >
        ↓
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="rounded-lg border border-orion-navy-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
      >
        ✕
      </button>
    </div>
  );
}

function ElementReferenceField({
  element,
  catalogs,
  onUpdate,
}: {
  element: SessionElement;
  catalogs: SessionCatalogs;
  onUpdate: (patch: Partial<SessionElement>) => void;
}) {
  const modalityLabel = (modalityId: string) =>
    catalogs.modalities.find((m) => m.id === modalityId)?.label ?? modalityId;

  switch (element.type) {
    case "digital_exercise":
      return (
        <select
          value={element.activityCatalogId}
          onChange={(e) => onUpdate({ activityCatalogId: e.target.value })}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        >
          <option value="">Selecciona un ejercicio…</option>
          {catalogs.activities.map((a) => (
            <option key={a.id} value={a.id}>
              {modalityLabel(a.modality_id)} · {a.name}
            </option>
          ))}
        </select>
      );
    case "evaluation":
      return (
        <select
          value={element.evaluationTemplateId}
          onChange={(e) => onUpdate({ evaluationTemplateId: e.target.value })}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        >
          <option value="">Selecciona una evaluación…</option>
          {catalogs.evaluations.own.length > 0 && (
            <optgroup label="Mías">
              {catalogs.evaluations.own.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          )}
          {catalogs.evaluations.defaults.length > 0 && (
            <optgroup label="Por defecto">
              {catalogs.evaluations.defaults.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      );
    case "resource_reference":
      return (
        <select
          value={element.resourceId}
          onChange={(e) => onUpdate({ resourceId: e.target.value })}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        >
          <option value="">Selecciona una ficha…</option>
          {catalogs.fichas.own.length > 0 && (
            <optgroup label="Mis fichas">
              {catalogs.fichas.own.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </optgroup>
          )}
          {catalogs.fichas.official.length > 0 && (
            <optgroup label="Oficiales">
              {catalogs.fichas.official.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      );
    case "physical_material":
      return (
        <input
          value={element.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre del material (p. ej. Brock Cord)"
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
      );
  }
}

function ElementRow({
  element,
  catalogs,
  onUpdate,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  element: SessionElement;
  catalogs: SessionCatalogs;
  onUpdate: (patch: Partial<SessionElement>) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-orion-navy-100 bg-orion-navy-100/30 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">
          {ELEMENT_TYPE_LABELS[element.type]}
        </p>
        <ReorderButtons onUp={onMoveUp} onDown={onMoveDown} onRemove={onRemove} removeLabel="Eliminar elemento" />
      </div>

      <ElementReferenceField element={element} catalogs={catalogs} onUpdate={onUpdate} />

      <div className="grid grid-cols-3 gap-2">
        <NumberField
          label="Duración (seg)"
          value={element.config.durationSeconds}
          onChange={(v) => onUpdate({ config: { ...element.config, durationSeconds: v } })}
        />
        <NumberField
          label="Repeticiones"
          value={element.config.reps}
          onChange={(v) => onUpdate({ config: { ...element.config, reps: v } })}
        />
        <NumberField
          label="Series"
          value={element.config.series}
          onChange={(v) => onUpdate({ config: { ...element.config, series: v } })}
        />
      </div>

      <textarea
        value={element.note}
        onChange={(e) => onUpdate({ note: e.target.value })}
        placeholder='Nota para esta sesión (p. ej. "Empezar con 800 ms. Si supera el 90%, reducir a 600 ms.")'
        rows={2}
        className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
      />
    </div>
  );
}

function AddElementMenu({ onAdd }: { onAdd: (type: SessionElementType) => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-orion-navy-600 hover:underline"
      >
        + Añadir elemento
      </button>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(ELEMENT_TYPE_LABELS) as SessionElementType[]).map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => {
            onAdd(type);
            setOpen(false);
          }}
          className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700 hover:bg-orion-navy-100"
        >
          {ELEMENT_TYPE_LABELS[type]}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-500"
      >
        Cancelar
      </button>
    </div>
  );
}

/**
 * Constructor de bloques: cada bloque tiene nombre + lista ordenada de
 * elementos. Reordenar es con botones ↑/↓ (sin librería de
 * drag-and-drop nueva) - mismo criterio de "sin dependencias nuevas"
 * que el resto del proyecto. Todas las mutaciones pasan por las
 * funciones puras de sessionForm.ts (inmutables), nunca se edita el
 * array directamente.
 */
export default function SessionBlocks({
  blocks,
  onChange,
  catalogs,
}: {
  blocks: SessionBlockDraft[];
  onChange: (blocks: SessionBlockDraft[]) => void;
  catalogs: SessionCatalogs;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-orion-navy-700">Bloques</p>
      {blocks.map((block, blockIndex) => (
        <div key={block.id} className="space-y-3 rounded-xl border border-orion-navy-200 bg-white p-4">
          <div className="flex items-start gap-2">
            <input
              value={block.name}
              onChange={(e) => onChange(updateBlockName(blocks, blockIndex, e.target.value))}
              placeholder={`Nombre del bloque ${blockIndex + 1} (p. ej. Calentamiento)`}
              className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm font-medium"
            />
            <ReorderButtons
              onUp={() => onChange(moveBlock(blocks, blockIndex, "up"))}
              onDown={() => onChange(moveBlock(blocks, blockIndex, "down"))}
              onRemove={() => onChange(removeBlockAt(blocks, blockIndex))}
              removeLabel="Eliminar bloque"
            />
          </div>

          <div className="space-y-2">
            {block.elements.map((element, elementIndex) => (
              <ElementRow
                key={element.id}
                element={element}
                catalogs={catalogs}
                onUpdate={(patch) => onChange(updateElementAt(blocks, blockIndex, elementIndex, patch))}
                onMoveUp={() => onChange(moveElement(blocks, blockIndex, elementIndex, "up"))}
                onMoveDown={() => onChange(moveElement(blocks, blockIndex, elementIndex, "down"))}
                onRemove={() => onChange(removeElementAt(blocks, blockIndex, elementIndex))}
              />
            ))}
          </div>

          <AddElementMenu onAdd={(type) => onChange(addElement(blocks, blockIndex, type))} />
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange(addBlock(blocks))}
        className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
      >
        + Añadir bloque
      </button>
    </div>
  );
}
