/**
 * Tratamiento de color compartido para las acciones principales de
 * CREACION (crear / añadir / nuevo) en toda la app — fondo ocre, texto
 * azul marino. Identidad visual 2.0: el pistacho NO sustituye al ocre
 * aquí (decisión explícita del usuario) - el ocre sigue siendo el color
 * reservado para CREACIÓN en toda la app; el pistacho es la identidad
 * de acento de ORION (disponibilidad, estados positivos, progreso), una
 * categoría funcional distinta. Se combina con las clases de
 * tamaño/posición propias de cada botón (que no cambian). Las acciones
 * normales (Guardar, Editar, Copiar enlace...) mantienen el azul marino
 * con texto blanco de siempre.
 */
export const CREATE_ACTION_CLASSES =
  "bg-orion-ocre-500 text-orion-navy-900 hover:bg-orion-ocre-600";
