/**
 * Iconos lineales de las tarjetas de /biblioteca - mismo estilo trazo
 * (stroke="currentColor", viewBox 24x24, strokeWidth 1.8, extremos/
 * uniones redondeados) ya usado en NavIcon.tsx, pero con varios
 * elementos por icono (NavIcon solo admite un <path>) - de ahí vivir en
 * su propio archivo en vez de ampliar PATHS allí.
 */
function IconBase({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ActivityIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
    </IconBase>
  );
}

export function FileTextIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </IconBase>
  );
}

export function ClipboardCheckIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </IconBase>
  );
}

export function CalendarDaysIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
      <path d="M16 18h.01" />
    </IconBase>
  );
}

/** Tres libros apilados horizontalmente (anchura decreciente de abajo
 * arriba, como una pila natural) - cada "libro" es un rectángulo con
 * esquinas redondeadas, mismo trazo que el resto de iconos de este
 * archivo. */
export function BooksStackIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <rect width="18" height="4" x="3" y="15" rx="1" />
      <rect width="16" height="4" x="4" y="10" rx="1" />
      <rect width="12" height="4" x="6" y="5" rx="1" />
    </IconBase>
  );
}

/** Caja de herramientas (inventario físico) - distinto de PackageIcon
 * (ya usado en "Consulta tu material") para no repetir icono entre dos
 * tarjetas de Biblioteca con significados distintos. */
export function ToolboxIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <rect width="20" height="14" x="2" y="7" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M2 13h20" />
      <path d="M12 13v.01" />
    </IconBase>
  );
}

export function PackageIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73Z" />
      <path d="M12 22V12" />
      <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
      <path d="m7.5 4.27 9 5.15" />
    </IconBase>
  );
}

/** Escudo con check (contenido oficial/certificado por ORION) - usado
 * solo para "Recursos ORION", para distinguirlo visualmente del resto
 * de iconos de "Mis ..." sin introducir ningún color nuevo. */
export function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </IconBase>
  );
}

export function BookOpenIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M12 5v16" />
      <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />
    </IconBase>
  );
}

/** Marcador de "guardado" (bookmark) - usado para "Recursos
 * guardados". */
export function BookmarkIcon({ className }: { className?: string }) {
  return (
    <IconBase className={className}>
      <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
    </IconBase>
  );
}
