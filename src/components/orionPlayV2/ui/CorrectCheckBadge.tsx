'use client'

/**
 * Insignia de acierto/respuesta correcta COMPARTIDA para el feedback
 * breve post-ensayo de los ejercicios de ORION Play V2 - circulo de
 * fondo pistacho suave (--orion-pistachio-200) con un check SVG de
 * trazo (mismo path ya usado en ExerciseSaveButton.tsx para el estado
 * "Guardado"), en vez del caracter "✓" de texto plano. Mismo par
 * pistacho-200/navy-700 ya usado en ResourceStateBadge para el estado
 * "Disponible" (contraste ya verificado en ese uso).
 *
 * Puramente visual - no sustituye ni envuelve ninguna logica de acierto
 * del ejercicio que la use; cada ejercicio sigue decidiendo cuando
 * mostrarla exactamente igual que decidia cuando mostrar el "✓" de
 * texto.
 */
export default function CorrectCheckBadge({ className }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orion-pistachio-200 ${className ?? ''}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 text-orion-navy-700"
      >
        <path d="M4.5 12.75l6 6 9-13.5" />
      </svg>
    </span>
  )
}
