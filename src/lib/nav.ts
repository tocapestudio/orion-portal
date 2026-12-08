export interface NavItem {
  label: string;
  href: string;
}

/**
 * Navegacion principal universal del Portal (PDF "FLUJO ORION"):
 * INICIO, MI AGENDA, PERFILES, VISUAL LAB, BIBLIOTECA, CHAT,
 * CONFIGURACION. Un unico origen de verdad para el Sidebar y para
 * el panel desplegable movil.
 *
 * "Diseñar" se retiró de aquí: la creación de contenido (fichas,
 * sesiones, materiales) ya vive en Biblioteca - no hay una segunda
 * puerta de entrada. "Estadísticas" (futura sección independiente,
 * orientada a monitorizar evolución de deportistas/ejercicios/
 * sesiones/métricas) NO se añade todavía a esta lista a propósito:
 * aún no existe ninguna pantalla a la que enlazar - añadir la
 * entrada antes que la pantalla dejaría un enlace roto. Añadir aquí
 * `{ label: "Estadísticas", href: "/estadisticas" }` es el único
 * paso pendiente cuando esa pantalla se implemente.
 */
export const NAV_ITEMS: NavItem[] = [
  { label: "Inicio", href: "/inicio" },
  { label: "Mi Agenda", href: "/mi-agenda" },
  { label: "Perfiles", href: "/perfiles" },
  { label: "Visual Lab", href: "/visual-lab" },
  { label: "Biblioteca", href: "/biblioteca" },
  { label: "Chat", href: "/chat" },
  { label: "Configuración", href: "/configuracion" },
];
