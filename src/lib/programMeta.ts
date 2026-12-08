/**
 * Identidad cromática de programa (PRISMA/KERATOS/AVANZA) — FUENTE ÚNICA
 * para toda la app (identidad visual 2.0, fase "colores de programa").
 * Antes existían 2 definiciones independientes (PROGRAM_COLOR aquí +
 * un STYLES propio en ProgramCard.tsx) que podían desincronizarse - se
 * centraliza todo aquí, ProgramCard ya no define sus propios colores.
 * No vive en Core (core.programs no tiene columna de color): es solo
 * presentación.
 *
 * 3 usos por programa, cada uno con su propio nivel de la escala
 * (valores en globals.css, --orion-prisma/-avanza*; Keratos reutiliza
 * navy existente, no tiene tokens propios):
 *   - dot: color solido, para el punto/swatch pequeño (listados,
 *     cabecera de /perfiles/[programa]) - visible sobre blanco.
 *   - badge: fondo MUY suave (opacidad baja) + texto oscuro - insignia
 *     de programa en la cabecera del perfil (ProgramBadgesEditor).
 *   - gradient: degradado diagonal de las 3 tarjetas grandes de
 *     /perfiles (bg-gradient-to-tl en ProgramCard.tsx - esquina oscura
 *     arriba-izquierda, clara abajo-derecha), con texto blanco
 *     uniforme en los 3 programas - decisión explícita del usuario;
 *     el stop más claro de Prisma/Avanza por sí solo no llega a 4.5:1
 *     con blanco (sí llegaba con texto navy, usado en una iteración
 *     anterior), pero se pidió texto blanco de todas formas.
 *
 * Restaurado tras una serie de ajustes posteriores que no dio el
 * resultado esperado (degradado oscuro→paleta luminosa+velo→color
 * sólido, en ese orden) - este es el estado estable previo a esa serie,
 * el último explícitamente aprobado antes de empezarla, con la
 * dirección del degradado invertida y texto blanco uniforme a
 * petición explícita posterior.
 */
export const PROGRAM_VISUAL: Record<
  string,
  { dot: string; badge: string; gradient: string; gradientText: string; gradientTextMuted: string }
> = {
  prisma: {
    dot: "bg-orion-prisma-dark",
    badge: "bg-orion-prisma/25 text-orion-navy-800",
    gradient: "from-orion-prisma to-orion-prisma-dark",
    gradientText: "text-white",
    gradientTextMuted: "text-white/80",
  },
  keratos: {
    dot: "bg-orion-navy-800",
    badge: "bg-orion-navy-100 text-orion-navy-800",
    gradient: "from-orion-navy-700 to-orion-navy-900",
    gradientText: "text-white",
    gradientTextMuted: "text-white/80",
  },
  avanza: {
    dot: "bg-orion-avanza-dark",
    badge: "bg-orion-avanza/20 text-orion-navy-800",
    gradient: "from-orion-avanza to-orion-avanza-dark",
    gradientText: "text-white",
    gradientTextMuted: "text-white/80",
  },
};

/** Variante de fallback para un id de programa desconocido - nunca
 * debería ocurrir en datos reales (programIds viene de core.programs),
 * pero evita que un valor inesperado rompa el render. */
export const PROGRAM_VISUAL_FALLBACK = {
  dot: "bg-orion-navy-400",
  badge: "bg-orion-navy-100 text-orion-navy-800",
  gradient: "from-orion-navy-600 to-orion-navy-800",
  gradientText: "text-white",
  gradientTextMuted: "text-white/80",
};

export const PROGRAM_DESCRIPTIONS: Record<string, string> = {
  prisma: "Terapia visual infantil",
  keratos: "Entrenamiento visual deportivo",
  avanza: "Entrenamiento visual y cognitivo para adultos",
};
