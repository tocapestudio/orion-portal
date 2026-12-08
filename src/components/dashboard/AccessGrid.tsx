import Link from "next/link";
import NavIcon from "@/components/layout/NavIcon";
import { SectionLabel } from "@/components/ui/Typography";

function AccessCard({
  href,
  label,
  tall,
}: {
  href: string;
  label: string;
  // Perfiles unicamente: en escritorio ocupa la altura combinada de
  // Mi Agenda + Biblioteca (h-full, estira dentro de la subcuadricula
  // de 2 columnas); en movil, sin una fila que la estire, cae a la
  // misma h-20 que el resto de tarjetas - nunca h-full suelta.
  tall?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex ${tall ? "h-20 md:h-full" : "h-20"} flex-col items-center justify-center gap-2 rounded-xl border border-orion-navy-100 bg-white text-center text-xs font-semibold text-orion-navy-800 shadow-sm transition hover:border-orion-navy-400 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2`}
    >
      <NavIcon href={href} className="h-6 w-6 text-orion-navy-600" />
      {label.toUpperCase()}
    </Link>
  );
}

function WideAccessButton({
  href,
  label,
  showDot,
  tone,
}: {
  href: string;
  label: string;
  showDot?: boolean;
  tone: "green" | "gray";
}) {
  // Tratamiento cromatico probado y aprobado sobre maqueta: pastel
  // suave pero perceptible (no el "apenas blanco" de una iteracion
  // anterior) - Chat reutiliza la propia escala pistacho ya existente
  // (--orion-pistachio-100/600/700, "fondo muy sutil"/"acento
  // saturado"/"contraste AA" segun sus propios comentarios en
  // globals.css), nunca un verde ajeno a la identidad. Configuracion reutiliza la escala navy (300/400) para
  // el borde y el hover - el unico valor sin token propio es su fondo
  // (gris azulado muy suave, mas claro que el navy-100 ya usado como
  // borde en el resto de tarjetas, por eso no hay un token existente
  // que sirva). Solo afecta a estas 2 tarjetas de Inicio
  // (WideAccessButton), no a Chat/Configuracion de la barra superior
  // ni de la barra lateral (ver Header.tsx/Sidebar.tsx, migrados por
  // separado).
  const toneClasses =
    tone === "green"
      ? "border-orion-pistachio-600 bg-orion-pistachio-100 hover:border-orion-pistachio-700"
      : "border-orion-navy-300 bg-[#F3F5F9] hover:border-orion-navy-400";

  return (
    <Link
      href={href}
      className={`relative flex h-20 items-center justify-center gap-2 rounded-xl border text-xs font-semibold text-orion-navy-800 shadow-sm transition hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2 ${toneClasses}`}
    >
      <NavIcon href={href} className="h-6 w-6 shrink-0 text-orion-navy-600" />
      <span>{label.toUpperCase()}</span>
      {showDot && (
        <span className="absolute right-2 top-2 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
      )}
    </Link>
  );
}

/**
 * Accesos principales de Inicio: composicion compacta con jerarquia
 * (Visual Lab destacado, mas grande y oscuro) en vez de una
 * cuadricula uniforme de 7 tarjetas iguales.
 *
 * Escritorio (`md:` en adelante), nueva distribucion de 3 columnas:
 * [Mi Agenda ] [          ] [           ]
 * [Biblioteca] [ Perfiles ] [ VISUAL LAB]
 * [   Chat    de Configuracion (fila ancha)] [           ]
 *
 * Mi Agenda y Biblioteca apiladas forman la columna izquierda;
 * Perfiles ocupa la columna central con la MISMA altura que esas dos
 * juntas (AccessCard `tall`, h-full dentro de esta subcuadricula de 2
 * columnas); debajo de ambas, Chat+Configuracion en una fila ancha
 * que ocupa las 2 columnas. Visual Lab sigue siendo la 3a columna,
 * h-full sobre la altura total del grupo izquierdo (sin cambios en su
 * propio marcado - su altura ya se adapta automaticamente a lo que
 * mida este grupo, igual que antes).
 *
 * Movil (por debajo de `md`): el grupo izquierdo abandona el grid y
 * vuelve a un `flex flex-col` simple - Mi Agenda, Biblioteca,
 * Perfiles (a su propia h-20, sin estirarse) y la fila de Chat/
 * Configuracion, en ese orden, cada uno a ancho completo. Visual Lab
 * conserva su banner horizontal (`h-32`) al final, como ya tenia.
 */
export default function AccessGrid({ hasUnreadChats }: { hasUnreadChats: boolean }) {
  return (
    <section>
      <SectionLabel as="h2" className="mb-2">
        Accesos principales
      </SectionLabel>

      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-3 md:col-span-2 md:grid md:grid-cols-2 md:items-stretch">
          <div className="flex flex-col gap-3">
            <AccessCard href="/mi-agenda" label="Mi Agenda" />
            <AccessCard href="/biblioteca" label="Biblioteca" />
          </div>
          <AccessCard href="/perfiles" label="Perfiles" tall />
          <div className="grid grid-cols-2 gap-3 md:col-span-2">
            <WideAccessButton href="/chat" label="Chat" showDot={hasUnreadChats} tone="green" />
            <WideAccessButton href="/configuracion" label="Configuración" tone="gray" />
          </div>
        </div>

        <Link
          href="/visual-lab"
          // Degradado diagonal (135deg) de azul marino profundo a celeste/
          // turquesa: combina orion-navy-950/800 (tokens existentes, la
          // base oscura ya usada en el resto de la marca) con un paso
          // intermedio turquesa (#2a9dc9, sin token propio - puente visual
          // entre el navy y el celeste) y orion-sky (#4dc8e8, el MISMO
          // token exacto del triangulo de play de la tarjeta ORION Play -
          // ver text-orion-sky en visual-lab/page.tsx) como ultimo stop.
          // El celeste mas brillante se concentra SOLO en el 25% final
          // (75%->100%, la esquina inferior-derecha) a proposito: el texto
          // centrado (items-center/justify-center) nunca llega a pisar esa
          // esquina, así que puede permanecer blanco (igual que el diseño
          // original) sin perder contraste - verificado por calculo WCAG
          // en el centro del boton (~7.6:1, zona navy/turquesa intermedia)
          // y en los tonos oscuros (aun mayor contraste); solo la esquina
          // mas clara (100%, orion-sky puro) cae a ~2:1, pero el texto no
          // se renderiza ahi. NavIcon hereda este mismo blanco via
          // stroke="currentColor", sin clase de color propia.
          className="flex h-32 flex-col items-center justify-center gap-2.5 rounded-2xl bg-[linear-gradient(135deg,var(--orion-navy-950)_0%,var(--orion-navy-800)_40%,#2a9dc9_75%,var(--orion-sky)_100%)] text-center text-base font-semibold text-white shadow-md transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orion-navy-800 md:h-full"
        >
          <NavIcon href="/visual-lab" className="h-9 w-9" />
          <span className="whitespace-nowrap tracking-wide">VISUAL LAB</span>
        </Link>
      </div>
    </section>
  );
}
