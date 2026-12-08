/**
 * Contenido narrativo de las fichas individuales de ORION Play (Fase
 * 3B de Recursos ORION). Fichero de SOLO contenido (sin Next/Supabase,
 * probable con node --test si se quisiera) - deliberadamente separado
 * de playRegistry.ts (Fase 1): ese registro sigue siendo la UNICA
 * fuente de verdad para id/titulo/descripcion corta/estado/href/lista
 * de parametros "verificados en tiempo de ejecucion" (ver su propia
 * documentacion interna). Este fichero NO redefine nada de eso - solo
 * añade la prosa y el detalle de configuracion que una ficha necesita
 * y que el registro no estaba pensado para llevar.
 *
 * Cada dato de aqui (mecanica, valor por defecto, rango, opcion) viene
 * de una lectura directa del codigo real de cada ejercicio, citada por
 * archivo:linea en la auditoria de esta misma fase:
 * - ReactionTimeExercise.tsx ("Go/No Go", id "reaction-time")
 * - SimpleReactionExercise.tsx ("Solo GO", id "simple-reaction")
 * - ClickTargetsExercise.tsx (id "click-targets")
 * - VisualMemoryExercise.tsx (id "visual-memory-precision")
 * Ningun valor de aqui esta inventado ni estimado - donde el codigo no
 * define un limite (p.ej. tope maximo de duracion en modo "por
 * tiempo"), se dice explicitamente que no existe, en vez de inventar
 * uno. Ninguna descripcion atribuye un beneficio clinico o cognitivo
 * no documentado en el propio codigo - se describe solo lo que el
 * ejercicio hace y lo que registra, nunca lo que "entrena" o "mejora".
 */

export interface PlayFichaConfigParam {
  /** Nombre comprensible del parametro - solo presentacion, nunca una
   * fuente de verdad distinta del campo tecnico real. */
  label: string;
  /** Nombre real del campo en la interfaz ExerciseConfig del componente. */
  name: string;
  description: string;
  type: string;
  defaultValue: string;
  range: string;
}

export interface PlayFichaScreenshot {
  /** Ruta publica real (public/...) - nunca una imagen generada. */
  src: string;
  title: string;
  description: string;
  /** Dimensiones reales en pixeles del archivo (tras el recorte limpio,
   * si lo hay) - permiten mostrar cada miniatura con su proporcion real
   * exacta, sin forzar un recorte adicional en la galeria. */
  width: number;
  height: number;
}

export interface PlayFichaContent {
  /** Capturas reales del ejercicio, en el orden en que deben mostrarse.
   * Vacio mientras no existan capturas reales para ese ejercicio - la
   * ficha debe mostrar entonces el aviso honesto de "captura pendiente",
   * nunca una imagen inventada. */
  screenshots: PlayFichaScreenshot[];
  overview: {
    whatIsIt: string;
    objective: string;
    dynamic: string;
    participantAction: string;
    /** Que registra el ejercicio (metricas reales) - nunca "que entrena". */
    recordedCapabilities: string[];
  };
  mechanics: {
    presentation: string[];
    expectedResponse: string[];
    advance: string[];
    endConditions: string[];
    onFinish: string[];
    particularities: string[];
  };
  configParams: PlayFichaConfigParam[];
  technical: {
    sourceFile: string;
    extraNotes: string[];
  };
}

const SHARED_DURATION_NOTE =
  "mínimo 15 s, ajustable en pasos de 15 s; atajos rápidos de 15/30/45/60/120/180/300 s. Sin tope máximo definido en el código.";
const SHARED_CONTRAST_DESCRIPTION =
  "Intensidad del color del estímulo respecto al fondo oscuro de ejecución: una mezcla lineal de canales RGB hacia el color de fondo, no un cálculo fotométrico/WCAG de contraste.";
const SHARED_PALETTE_RANGE = "Paleta fija de 10 colores (sin selector libre).";

export const PLAY_FICHA_CONTENT: Record<string, PlayFichaContent> = {
  "reaction-time": {
    screenshots: [
      {
        src: "/recursos-orion/play/reaction-time/clean/stimulus-go.png",
        title: "Estímulo GO",
        description: "Pantalla de ejecución mostrando la señal GO (círculo verde) durante un intento, con el contador de intento en la parte superior.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/reaction-time/clean/stimulus-no-go.png",
        title: "Estímulo NO GO",
        description: "Pantalla de ejecución mostrando la señal NO GO (círculo rojo) durante un intento.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/reaction-time/clean/feedback-completado.png",
        title: "Pantalla de finalización",
        description: "Resumen inmediato al completar el ejercicio: éxitos, fallos, precisión y tiempo de reacción medio.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/reaction-time/clean/resultados.png",
        title: "Pantalla de resultados",
        description: "Resultados completos dentro del portal, con las opciones de repetir el ejercicio o cambiar su configuración.",
        width: 1920,
        height: 912,
      },
      {
        src: "/recursos-orion/play/reaction-time/clean/resultados-desglose.png",
        title: "Desglose por intento",
        description: "Resultados con el desglose expandido: señal, resultado y tiempo de cada intento registrado.",
        width: 1920,
        height: 912,
      },
    ],
    overview: {
      whatIsIt:
        "Ejercicio de tiempo de reacción con distinción Go/No-Go: en cada intento aparece una señal GO o una señal NO GO, y solo se debe responder a la señal GO.",
      objective:
        "Registrar el tiempo de reacción ante la señal GO y el resultado de la respuesta (o ausencia de respuesta) ante la señal NO GO.",
      dynamic:
        "Los intentos se presentan uno a uno dentro de un círculo central. Según la distribución configurada, cada intento es GO o NO GO: en modo fijo se construye de antemano una secuencia con una proporción exacta de GO (orden barajado); en modo aleatorio (el predeterminado) cada intento decide su tipo de forma independiente con una probabilidad de GO sorteada una sola vez, automáticamente, entre 50% y 90%, al iniciar la sesión.",
      participantAction:
        "Hacer clic (o pulsar la barra espaciadora) únicamente cuando aparece la señal GO, y no hacer nada cuando aparece la señal NO GO.",
      recordedCapabilities: [
        "Tiempo de reacción de cada respuesta válida a GO (en ms)",
        "Aciertos (clic en GO a tiempo, o ausencia de clic en NO GO)",
        "Fallos: \"falsas alarmas\" (clic durante NO GO) y \"omisiones\" (no responder a GO a tiempo)",
        "Porcentaje de precisión sobre los intentos resueltos",
      ],
    },
    mechanics: {
      presentation: [
        "Pantalla completa, fondo oscuro, con un círculo central (288–320 px según el tamaño de pantalla).",
        "Mientras se espera el siguiente intento se muestra una cruz de fijación \"+\", sin color.",
        "Señal GO: el círculo se rellena con el color configurado de GO (verde por defecto) y muestra el texto \"GO\".",
        "Señal NO GO: el círculo se rellena con el color configurado de NO GO (rojo por defecto) y muestra el texto \"NO GO\".",
        "Ambos colores pasan por el mismo ajuste de contraste (mezcla lineal hacia el fondo) antes de mostrarse.",
      ],
      expectedResponse: [
        "GO + clic/espacio dentro de 1000 ms → acierto, se registra el tiempo de reacción.",
        "GO sin respuesta dentro de 1000 ms → fallo por omisión (\"¡Muy lento!\"), no se guarda ningún tiempo de reacción.",
        "NO GO + clic/espacio → fallo por falsa alarma (\"✗ ¡No hagas clic!\").",
        "NO GO sin respuesta dentro de 1500 ms → acierto por inhibición correcta.",
      ],
      advance: [
        "Entre intentos hay una espera aleatoria dentro del rango configurado (por defecto, entre 1500 y 3000 ms).",
        "No existe ninguna regla de alternancia forzada: pueden darse rachas de varios GO o varios NO GO consecutivos por puro azar.",
      ],
      endConditions: [
        "Modo \"por repeticiones\": termina al completarse el número de intentos configurado.",
        "Modo \"por tiempo\": termina al agotarse la duración configurada; en este modo la distribución de GO/NO GO siempre es aleatoria (el modo fijo no está disponible, porque necesita conocer de antemano el número total de intentos).",
        "También puede detenerse manualmente en cualquier momento.",
      ],
      onFinish: [
        "Pantalla de \"¡Completado!\" con éxitos, fallos, precisión y tiempo medio de reacción.",
        "A continuación, una pantalla de resultados completa con el desglose por intento (señal, resultado y tiempo).",
        "Si se detiene manualmente antes de terminar, se muestra el mismo desglose con las métricas parciales acumuladas hasta ese momento, y el intento quedará marcado como \"interrumpido\" en vez de \"completado\".",
      ],
      particularities: [
        "La probabilidad real de GO en modo aleatorio (50%–90%, sorteada al iniciar la sesión) no es el mismo valor que el deslizador de \"proporción de GO\", que solo se aplica en modo fijo.",
        "Mostrar u ocultar el símbolo/tiempo tras cada intento es puramente visual: no cambia ninguna métrica guardada.",
        "Un intento sin respuesta nunca registra un tiempo de reacción inventado: queda como \"sin dato\".",
      ],
    },
    configParams: [
      {
        label: "Modo de finalización",
        name: "endMode",
        description: "Modo de finalización del ejercicio.",
        type: "Selector de 2 opciones",
        defaultValue: "\"repetitions\" (por repeticiones)",
        range: "\"repetitions\" (por repeticiones) / \"time\" (por tiempo)",
      },
      {
        label: "Número de intentos",
        name: "totalTrials",
        description: "Número de intentos, cuando el modo de fin es \"por repeticiones\".",
        type: "Número (deslizador)",
        defaultValue: "20",
        range: "5 a 50, en pasos de 5",
      },
      {
        label: "Duración",
        name: "durationSeconds",
        description: "Duración del ejercicio, cuando el modo de fin es \"por tiempo\".",
        type: "Número (segundos)",
        defaultValue: "120 s",
        range: SHARED_DURATION_NOTE,
      },
      {
        label: "Distribución de GO",
        name: "goDistribution",
        description:
          "Cómo se decide qué intentos son GO. En \"fija\" se reparte una proporción exacta (orden barajado); en \"aleatoria\" cada intento se decide de forma independiente. Solo puede elegirse \"fija\" si el modo de fin es \"por repeticiones\" (en modo \"por tiempo\" siempre es aleatoria).",
        type: "Selector de 2 opciones",
        defaultValue: "\"random\" (aleatoria)",
        range: "\"fixed\" (fija) / \"random\" (aleatoria)",
      },
      {
        label: "Proporción de GO",
        name: "goRatio",
        description:
          "Proporción de intentos GO. Solo tiene efecto en distribución fija: en distribución aleatoria la probabilidad real de GO se sortea automáticamente (entre 50% y 90%) al iniciar la sesión, sin usar este valor.",
        type: "Número (deslizador)",
        defaultValue: "0.7",
        range: "0 a 1, en pasos de 0.1",
      },
      {
        label: "Intervalo mínimo entre intentos",
        name: "intervalMinMs",
        description: "Límite inferior de la espera aleatoria entre el final de un intento y la aparición del siguiente.",
        type: "Número (milisegundos)",
        defaultValue: "1500 ms",
        range: "200 a 5000 ms, en pasos de 100",
      },
      {
        label: "Intervalo máximo entre intentos",
        name: "intervalMaxMs",
        description: "Límite superior de la espera aleatoria entre el final de un intento y la aparición del siguiente.",
        type: "Número (milisegundos)",
        defaultValue: "3000 ms",
        range: "200 a 5000 ms, en pasos de 100",
      },
      {
        label: "Color de la señal GO",
        name: "goColor",
        description: "Color con el que se muestra la señal GO.",
        type: "Color",
        defaultValue: "Verde #22c55e",
        range: SHARED_PALETTE_RANGE,
      },
      {
        label: "Color de la señal NO GO",
        name: "noGoColor",
        description: "Color con el que se muestra la señal NO GO.",
        type: "Color",
        defaultValue: "Rojo #ef4444",
        range: SHARED_PALETTE_RANGE,
      },
      {
        label: "Contraste",
        name: "contrastPercent",
        description: SHARED_CONTRAST_DESCRIPTION,
        type: "Número (deslizador, %)",
        defaultValue: "100%",
        range: "10% a 100%, en pasos de 5",
      },
      {
        label: "Mostrar feedback",
        name: "showFeedback",
        description: "Mostrar u ocultar el símbolo de acierto/fallo y el tiempo tras cada intento (solo visual).",
        type: "Interruptor",
        defaultValue: "Activado",
        range: "Activado / Desactivado",
      },
    ],
    technical: {
      sourceFile: "src/components/orionPlayV2/exercises/ReactionTimeExercise.tsx",
      extraNotes: [],
    },
  },

  "click-targets": {
    screenshots: [
      {
        src: "/recursos-orion/play/click-targets/clean/stimulus-target.png",
        title: "Objetivo en pantalla",
        description: "Pantalla de ejecución mostrando el objetivo circular en una posición aleatoria, con los contadores de objetivos y errores en la parte superior.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/click-targets/clean/feedback-completado.png",
        title: "Pantalla de finalización",
        description: "Resumen inmediato al completar el ejercicio: objetivos presentados, aciertos, fallos, precisión, tiempo medio y tiempo total.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/click-targets/clean/resultados.png",
        title: "Pantalla de resultados",
        description: "Resultados completos dentro del portal, con las opciones de repetir el ejercicio o cambiar su configuración.",
        width: 1920,
        height: 912,
      },
      {
        src: "/recursos-orion/play/click-targets/clean/resultados-desglose.png",
        title: "Desglose por objetivo",
        description: "Resultados con el desglose expandido: resultado (acierto/fallo) y tiempo de cada objetivo registrado.",
        width: 1920,
        height: 912,
      },
    ],
    overview: {
      whatIsIt:
        "Ejercicio de velocidad y precisión: aparece un único objetivo circular en una posición aleatoria de la pantalla y hay que hacer clic sobre él.",
      objective: "Registrar el tiempo de respuesta y la precisión (clic dentro o fuera del objetivo) en cada intento.",
      dynamic:
        "Los objetivos aparecen de uno en uno en posiciones aleatorias dentro del área de ejecución. Cada clic dentro del área —esté o no dentro del objetivo— resuelve ese intento de inmediato; no hay una segunda oportunidad sobre el mismo objetivo.",
      participantAction: "Hacer clic sobre cada objetivo en cuanto aparece, lo antes posible.",
      recordedCapabilities: [
        "Tiempo de respuesta de cada intento (acierto o fallo)",
        "Aciertos (clic dentro del objetivo) y fallos (clic fuera)",
        "Porcentaje de precisión y mejor tiempo registrado",
      ],
    },
    mechanics: {
      presentation: [
        "Un único objetivo circular visible a la vez, de tamaño fijo (el doble del radio configurado), sin ninguna animación de pulso.",
        "Posición aleatoria dentro del área de ejecución, con un margen de 80 px respecto a los bordes.",
        "Si la cruz de fijación está activada, el objetivo evita aparecer demasiado cerca del centro de la pantalla (hasta 20 intentos de reubicación antes de permitirlo igualmente).",
        "El color del objetivo pasa por el mismo ajuste de contraste (mezcla lineal hacia el fondo) que el resto de ejercicios.",
        "Cruz de fijación central opcional, estática (no parpadea) y que no bloquea los clics.",
      ],
      expectedResponse: [
        "Un clic dentro del círculo del objetivo (distancia al centro ≤ su radio configurado) = acierto.",
        "Un clic en cualquier otro punto del área mientras el objetivo está visible = fallo.",
        "En ambos casos el intento se resuelve inmediatamente: no se puede reintentar un objetivo fallado.",
      ],
      advance: [
        "Tras resolverse un intento (acierto o fallo), hay una pausa antes de que aparezca el siguiente objetivo, según el modo de intervalo: inmediata (sin pausa), fija (siempre la misma duración) o aleatoria (una duración distinta, sorteada de nuevo cada vez, dentro de un rango).",
        "El tiempo de reacción registrado se fija antes de esa pausa, por lo que nunca la incluye.",
      ],
      endConditions: [
        "Modo \"por repeticiones\": termina al resolverse el número de objetivos configurado.",
        "Modo \"por tiempo\": termina al agotarse la duración configurada; si en ese momento hay un objetivo visible sin responder, se descarta sin registrarse.",
        "También puede detenerse manualmente en cualquier momento.",
      ],
      onFinish: [
        "Pantalla de \"¡Completado!\" con objetivos presentados, aciertos, fallos, precisión, tiempo medio y tiempo total.",
        "Pantalla de resultados con 6 indicadores (incluye el mejor tiempo registrado entre los aciertos) y un desglose por objetivo (acierto/fallo y tiempo de cada uno).",
        "Si se detiene manualmente, se muestra el mismo desglose con las métricas parciales, marcado como \"interrumpido\".",
      ],
      particularities: [
        "El tamaño configurado define el radio del objetivo; el círculo que se ve en pantalla mide el doble de ese valor.",
        "El \"mejor tiempo\" solo se calcula sobre los aciertos; si no hay ninguno, se muestra como no disponible (nunca un valor inventado).",
        "Mostrar u ocultar el ✓/✕ y el tiempo tras cada clic es puramente visual: no cambia ninguna métrica guardada.",
      ],
    },
    configParams: [
      {
        label: "Modo de finalización",
        name: "endMode",
        description: "Modo de finalización del ejercicio.",
        type: "Selector de 2 opciones",
        defaultValue: "\"repetitions\" (por repeticiones)",
        range: "\"repetitions\" (por repeticiones) / \"time\" (por tiempo)",
      },
      {
        label: "Número de objetivos",
        name: "targetCount",
        description: "Número de objetivos (\"repeticiones\"), cuando el modo de fin es \"por repeticiones\".",
        type: "Número (deslizador)",
        defaultValue: "15",
        range: "5 a 30, en pasos de 1",
      },
      {
        label: "Duración",
        name: "durationSeconds",
        description: "Duración del ejercicio, cuando el modo de fin es \"por tiempo\".",
        type: "Número (segundos)",
        defaultValue: "120 s",
        range: SHARED_DURATION_NOTE,
      },
      {
        label: "Tamaño del objetivo",
        name: "targetSize",
        description: "Radio del objetivo circular en píxeles (el círculo mostrado mide el doble de este valor).",
        type: "Número (px)",
        defaultValue: "32",
        range: "16 a 64, en pasos de 4",
      },
      {
        label: "Color del objetivo",
        name: "targetColor",
        description: "Color del objetivo.",
        type: "Color",
        defaultValue: "Azul #3b82f6",
        range: SHARED_PALETTE_RANGE,
      },
      {
        label: "Contraste",
        name: "contrastPercent",
        description: SHARED_CONTRAST_DESCRIPTION,
        type: "Número (deslizador, %)",
        defaultValue: "100%",
        range: "10% a 100%, en pasos de 5",
      },
      {
        label: "Cruz de fijación",
        name: "showFixation",
        description: "Mostrar una cruz de fijación estática en el centro de la pantalla.",
        type: "Interruptor",
        defaultValue: "Desactivado",
        range: "Activado / Desactivado",
      },
      {
        label: "Mostrar feedback",
        name: "showFeedback",
        description: "Mostrar u ocultar el símbolo de acierto/fallo y el tiempo tras cada clic (solo visual).",
        type: "Interruptor",
        defaultValue: "Activado",
        range: "Activado / Desactivado",
      },
      {
        label: "Modo de intervalo",
        name: "intervalMode",
        description: "Cómo se decide la pausa entre un objetivo resuelto y la aparición del siguiente.",
        type: "Selector de 3 opciones",
        defaultValue: "\"fixed\" (fijo)",
        range: "\"immediate\" (inmediato) / \"fixed\" (fijo) / \"random\" (aleatorio)",
      },
      {
        label: "Intervalo fijo",
        name: "fixedIntervalMs",
        description: "Duración de la pausa entre objetivos cuando el modo de intervalo es \"fijo\".",
        type: "Número (milisegundos)",
        defaultValue: "800 ms",
        range: "0 a 2000 ms, en pasos de 100",
      },
      {
        label: "Rango de intervalo aleatorio",
        name: "randomIntervalMinMs / randomIntervalMaxMs",
        description: "Rango de la pausa entre objetivos cuando el modo de intervalo es \"aleatorio\" (se sortea un valor nuevo cada vez).",
        type: "Número (milisegundos)",
        defaultValue: "500 ms / 2000 ms",
        range: "0 a 2000 ms, en pasos de 100",
      },
    ],
    technical: {
      sourceFile: "src/components/orionPlayV2/exercises/ClickTargetsExercise.tsx",
      extraNotes: [],
    },
  },

  "visual-memory-precision": {
    screenshots: [
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/ready.png",
        title: "Inicio de ronda",
        description: "Pantalla previa a la memorización: cuadrícula vacía, contador de ronda y el botón \"Comprobar\", aún sin ninguna celda seleccionada.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/memorize.png",
        title: "Fase de memorización",
        description: "Celdas del patrón iluminadas durante la cuenta atrás de memorización.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/recall.png",
        title: "Fase de recuerdo",
        description: "Cuadrícula ya en blanco durante la fase de recuerdo, con las celdas seleccionadas hasta el momento (5 de 5 en esta captura) antes de pulsar \"Comprobar\".",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/feedback-ronda.png",
        title: "Resultado de la ronda",
        description: "Resultado de una ronda: borde de color por celda (verde = acertada, ámbar = olvidada, rojo = incorrecta) junto con el resumen de aciertos, olvidos y errores de esa ronda.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/feedback-completado.png",
        title: "Pantalla de finalización",
        description: "Resumen inmediato al completar el ejercicio: precisión, celdas correctas, incorrectas y olvidadas.",
        width: 1920,
        height: 912,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/resultados.png",
        title: "Pantalla de resultados",
        description: "Resultados completos dentro del portal, con precisión, correctas, incorrectas, olvidadas y número de rondas completadas.",
        width: 1920,
        height: 912,
      },
      {
        src: "/recursos-orion/play/visual-memory-precision/clean/resultados-desglose.png",
        title: "Progresión por ronda",
        description: "Resultados con el desglose expandido: tamaño de cuadrícula, número de celdas, precisión y si cada ronda fue perfecta.",
        width: 1920,
        height: 912,
      },
    ],
    overview: {
      whatIsIt:
        "Ejercicio de memoria de patrones espaciales sobre una cuadrícula: en cada ronda se iluminan brevemente algunas celdas y hay que volver a seleccionar exactamente esas mismas celdas.",
      objective:
        "Registrar cuántas celdas del patrón se seleccionan correctamente, cuántas se olvidan y cuántas se seleccionan por error, ronda a ronda.",
      dynamic:
        "Cada ronda memoriza un patrón de celdas iluminadas distinto; tras el tiempo de memorización la cuadrícula queda en blanco y hay que volver a marcar las celdas recordadas antes de confirmar la respuesta.",
      participantAction:
        "Memorizar las celdas iluminadas durante la cuenta atrás, después seleccionar las que se recuerden y pulsar \"Comprobar\".",
      recordedCapabilities: [
        "Celdas correctas, olvidadas e incorrectas, acumuladas a lo largo de todas las rondas completadas",
        "Porcentaje de precisión sobre el total de celdas a memorizar",
        "Número de rondas completadas (y, en modo progresivo, el tamaño de cuadrícula más avanzado alcanzado)",
      ],
    },
    mechanics: {
      presentation: [
        "Cuadrícula cuadrada (mismo número de filas y columnas, según el tamaño configurado).",
        "Fase de memorización: las celdas del patrón se iluminan con el color configurado; una cuenta atrás visible marca los segundos restantes.",
        "Fase de fijación opcional: la cuadrícula se oculta (sin cambiar de tamaño) y se muestra una cruz \"+\" central durante el tiempo configurado.",
        "Fase de recuerdo: la cuadrícula vuelve a mostrarse vacía y se puede interactuar con cada celda.",
        "Fase de resultado de la ronda (~2 s): cada celda se marca con un borde de color — verde si estaba en el patrón y se seleccionó, ámbar si estaba en el patrón y no se seleccionó, rojo si se seleccionó sin estar en el patrón — junto con un resumen de aciertos/olvidos/errores de esa ronda.",
      ],
      expectedResponse: [
        "Durante la fase de recuerdo, cada clic en una celda la selecciona o deselecciona (un contador muestra cuántas celdas se han marcado frente al tamaño del patrón).",
        "La ronda se evalúa solo al pulsar \"Comprobar\": no hay corrección celda a celda antes de confirmar.",
        "Una ronda se considera perfecta únicamente si todas las celdas del patrón se seleccionaron, ninguna de más y ninguna de menos.",
      ],
      advance: [
        "Tras la fase de resultado de cada ronda, comienza automáticamente la siguiente ronda (salvo que el ejercicio haya terminado).",
        "En modo progresivo, la dificultad solo aumenta tras una ronda perfecta: la cuadrícula crece en filas y columnas y se añade una celda más al patrón; una ronda no perfecta repite exactamente el mismo nivel con un patrón nuevo (el nivel nunca retrocede).",
      ],
      endConditions: [
        "Modo \"por repeticiones\": termina al completarse el número de rondas configurado.",
        "Modo \"por tiempo\": termina al agotarse la duración configurada; si el tiempo se acaba en mitad de una ronda (memorizando, en fijación o seleccionando, antes de pulsar \"Comprobar\"), esa ronda se descarta y no se cuenta.",
        "Modo \"progresivo\": no tiene un final natural (la dificultad sigue subiendo mientras se acierte) — solo termina al detenerlo manualmente.",
        "En cualquier modo también puede detenerse manualmente en cualquier momento.",
      ],
      onFinish: [
        "Pantalla de \"¡Completado!\" con precisión, celdas correctas, incorrectas y olvidadas (o un mensaje explícito de \"sin rondas completadas\" si se detuvo antes de terminar ninguna ronda).",
        "Pantalla de resultados con esos mismos indicadores, el número de rondas completadas y, en modo progresivo, el tamaño de cuadrícula más avanzado alcanzado.",
        "Desglose desplegable con cada ronda completada: tamaño de cuadrícula, número de celdas, precisión y si fue perfecta o no.",
      ],
      particularities: [
        "Estado real de este ejercicio: Parcialmente implementado. El mecanismo de juego funciona de principio a fin (incluido el modo demo), pero hoy no existe la fila de catálogo de actividades que permitiría guardar un intento real de un deportista fuera del modo demo — debe crearla un administrador. Por eso esta ficha no ofrece un botón para iniciarlo como ejercicio real: falta esa pieza de configuración en el sistema, no una funcionalidad del ejercicio en sí.",
        "En modo progresivo, la cuadrícula inicial nunca empieza con más de 7 filas aunque el tamaño configurado sea mayor (en ese caso, las columnas iniciales sí respetan el valor configurado). Al llegar a 7 filas, estas dejan de crecer y solo siguen aumentando las columnas, hasta un máximo de 10; a partir de ahí, el nivel se mantiene fijo indefinidamente.",
        "A diferencia de los otros tres ejercicios, detener este manualmente no genera un estado \"interrumpido\" distinto: siempre se muestra como \"completado\", con las rondas ya acumuladas hasta ese momento.",
      ],
    },
    configParams: [
      {
        label: "Tamaño de la cuadrícula",
        name: "gridSize",
        description: "Tamaño del lado de la cuadrícula (cuadrada: mismo número de filas y columnas).",
        type: "Número (deslizador)",
        defaultValue: "4",
        range: "3 a 10, en pasos de 1",
      },
      {
        label: "Número de celdas del patrón",
        name: "patternCount",
        description: "Número de celdas a memorizar por ronda. Se reajusta automáticamente si la cuadrícula configurada es más pequeña.",
        type: "Número (deslizador)",
        defaultValue: "5",
        range: "3 hasta el número total de celdas de la cuadrícula (lado × lado)",
      },
      {
        label: "Tamaño de celda",
        name: "cellSize",
        description: "Tamaño visual de cada celda. Puede reducirse automáticamente si no cabe en la pantalla real; nunca se amplía por encima del valor elegido.",
        type: "Selector de 3 opciones",
        defaultValue: "\"medium\" (mediana, 48 px)",
        range: "\"small\" (32 px) / \"medium\" (48 px) / \"large\" (80 px)",
      },
      {
        label: "Tiempo de memorización",
        name: "memorizeTimeSec",
        description: "Segundos de memorización del patrón, mostrados como cuenta atrás.",
        type: "Número (deslizador, segundos)",
        defaultValue: "3 s",
        range: "2 a 10 s, en pasos de 1",
      },
      {
        label: "Color del estímulo",
        name: "stimulusColor",
        description: "Color de las celdas del patrón durante la memorización.",
        type: "Color",
        defaultValue: "Azul #3b82f6",
        range: SHARED_PALETTE_RANGE,
      },
      {
        label: "Contraste",
        name: "contrastPercent",
        description: SHARED_CONTRAST_DESCRIPTION,
        type: "Número (deslizador, %)",
        defaultValue: "100%",
        range: "10% a 100%, en pasos de 5",
      },
      {
        label: "Modo de finalización",
        name: "endMode",
        description: "Modo de finalización del ejercicio.",
        type: "Selector de 3 opciones",
        defaultValue: "\"repetitions\" (por repeticiones)",
        range: "\"repetitions\" (por repeticiones) / \"time\" (por tiempo) / \"progressive\" (progresivo)",
      },
      {
        label: "Número de rondas",
        name: "repetitions",
        description: "Número de rondas, cuando el modo de fin es \"por repeticiones\".",
        type: "Número (deslizador)",
        defaultValue: "5",
        range: "5 a 20, en pasos de 5",
      },
      {
        label: "Duración",
        name: "durationSeconds",
        description: "Duración del ejercicio, cuando el modo de fin es \"por tiempo\".",
        type: "Número (segundos)",
        defaultValue: "120 s",
        range: SHARED_DURATION_NOTE,
      },
      {
        label: "Fase de fijación",
        name: "showFixation",
        description: "Mostrar una fase de fijación (cruz central) entre la memorización y el recuerdo.",
        type: "Interruptor",
        defaultValue: "Desactivado",
        range: "Activado / Desactivado",
      },
      {
        label: "Duración de la fijación",
        name: "fixationDurationMs",
        description: "Duración de la fase de fijación, cuando está activada.",
        type: "Selector de valores cerrados",
        defaultValue: "1000 ms",
        range: "250 / 500 / 750 / 1000 / 1500 / 2000 / 3000 ms",
      },
    ],
    technical: {
      sourceFile: "src/components/orionPlayV2/exercises/VisualMemoryExercise.tsx",
      extraNotes: [
        "Estado degradado automáticamente de \"Disponible\" a \"Parcialmente implementado\" por el agregador del catálogo (getEcosystemCatalog), al no encontrar hoy ninguna fila con modalidad \"play\" y nombre \"visual-memory-precision\" en el catálogo de actividades. Si en el futuro se crea esa fila, este recurso pasará a \"Disponible\" sin tener que modificar ninguna ficha ni listado.",
      ],
    },
  },

  "simple-reaction": {
    screenshots: [
      {
        src: "/recursos-orion/play/simple-reaction/clean/ready.png",
        title: "Espera del estímulo",
        description: "Pantalla de ejecución durante la espera: cruz de fijación central y leyenda indicando que la respuesta puede darse con clic o con la barra espaciadora.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/simple-reaction/clean/stimulus.png",
        title: "Estímulo GO",
        description: "Pantalla de ejecución mostrando el estímulo (círculo con el texto \"GO\"; en esta captura en color amarillo, el color es configurable).",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/simple-reaction/clean/feedback-completado.png",
        title: "Pantalla de finalización",
        description: "Resumen inmediato al completar el ejercicio: intentos válidos, omisiones, anticipaciones y tiempo de reacción medio.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/recursos-orion/play/simple-reaction/clean/resultados.png",
        title: "Pantalla de resultados",
        description: "Resultados completos dentro del portal, con los cuatro indicadores de tiempo (media, mejor, mediana y peor).",
        width: 1920,
        height: 912,
      },
      {
        src: "/recursos-orion/play/simple-reaction/clean/resultados-desglose.png",
        title: "Desglose por intento",
        description: "Resultados con el desglose expandido: resultado (válida, omisión o anticipada) y tiempo de cada intento registrado.",
        width: 1920,
        height: 912,
      },
    ],
    overview: {
      whatIsIt:
        "Variante simple del tiempo de reacción: un único tipo de estímulo (sin señal de inhibición). Es importante no confundirlo con Go/No Go: aquí nunca aparece una señal \"NO GO\".",
      objective: "Registrar el tiempo de reacción ante un único tipo de estímulo, sin ninguna dimensión de inhibición.",
      dynamic:
        "Los intentos se presentan uno a uno. En cada uno aparece siempre el mismo tipo de estímulo (no hay ninguna decisión de \"qué tipo de señal mostrar\", a diferencia de Go/No Go).",
      participantAction: "Responder (clic o barra espaciadora) en cuanto aparezca el estímulo.",
      recordedCapabilities: [
        "Tiempo de reacción de cada respuesta válida (en ms)",
        "Omisiones (no responder a tiempo) y anticipaciones (responder antes de que aparezca el estímulo)",
        "Estadísticos de tiempo de reacción: media, mínimo, máximo y mediana",
      ],
    },
    mechanics: {
      presentation: [
        "Mismo estímulo visual que la señal GO de Go/No Go: círculo central (288–320 px), cruz de fijación \"+\" mientras se espera, relleno de color configurado con el texto \"GO\" cuando aparece.",
        "El color pasa por el mismo ajuste de contraste (mezcla lineal hacia el fondo) que el resto de ejercicios.",
      ],
      expectedResponse: [
        "Respuesta dentro de 1000 ms desde que aparece el estímulo = válida, se registra el tiempo de reacción.",
        "Sin respuesta dentro de 1000 ms = omisión, no se guarda ningún tiempo de reacción.",
        "Respuesta mientras todavía se está esperando el estímulo (antes de que aparezca) = anticipación: se cuenta aparte y NO sustituye el resultado válido/omisión de ese mismo intento (un intento con anticipación puede, además, resolverse como válido u omisión por separado).",
      ],
      advance: [
        "Entre intentos hay una espera aleatoria dentro del rango configurado (por defecto, entre 1500 y 3000 ms) — el mismo mecanismo que en Go/No Go.",
      ],
      endConditions: [
        "Modo \"por repeticiones\": termina al completarse el número de intentos configurado.",
        "Modo \"por tiempo\": termina al agotarse la duración configurada.",
        "También puede detenerse manualmente en cualquier momento.",
      ],
      onFinish: [
        "Pantalla de \"¡Completado!\" con intentos válidos, omisiones, anticipaciones y tiempo medio de reacción.",
        "Pantalla de resultados con cuatro indicadores de tiempo (media, mejor, mediana y peor, calculados solo sobre los intentos válidos) y un desglose de cada evento registrado.",
        "Si se detiene manualmente, se muestra el mismo desglose con las métricas parciales, marcado como \"interrumpido\".",
      ],
      particularities: [
        "Diferencia clave respecto a Go/No Go: aquí no existe ninguna señal de inhibición ni distinción de tipos de estímulo — se trata de un tiempo de reacción simple, nunca de una tarea Go/No-Go.",
        "Una anticipación no cancela ni cambia el resultado válido/omisión del intento en el que ocurre: son dos datos independientes del mismo intento.",
        "Nota técnica de persistencia: por una deuda técnica ya documentada en el código, este ejercicio reutiliza deliberadamente la fila de catálogo de actividades de Go/No Go para guardar sus resultados reales, en vez de tener una propia — esto no afecta a su funcionamiento ni a sus métricas, solo a qué fila de catálogo queda asociada internamente.",
      ],
    },
    configParams: [
      {
        label: "Modo de finalización",
        name: "endMode",
        description: "Modo de finalización del ejercicio.",
        type: "Selector de 2 opciones",
        defaultValue: "\"repetitions\" (por repeticiones)",
        range: "\"repetitions\" (por repeticiones) / \"time\" (por tiempo)",
      },
      {
        label: "Número de intentos",
        name: "totalTrials",
        description: "Número de intentos, cuando el modo de fin es \"por repeticiones\".",
        type: "Número (deslizador)",
        defaultValue: "20",
        range: "5 a 50, en pasos de 5",
      },
      {
        label: "Duración",
        name: "durationSeconds",
        description: "Duración del ejercicio, cuando el modo de fin es \"por tiempo\".",
        type: "Número (segundos)",
        defaultValue: "120 s",
        range: SHARED_DURATION_NOTE,
      },
      {
        label: "Rango de espera entre intentos",
        name: "intervalMinMs / intervalMaxMs",
        description: "Rango de la espera aleatoria entre el final de un intento y la aparición del siguiente.",
        type: "Número (milisegundos)",
        defaultValue: "1500 ms / 3000 ms",
        range: "200 a 5000 ms, en pasos de 100",
      },
      {
        label: "Color del estímulo",
        name: "stimulusColor",
        description: "Color del estímulo. Al no existir distinción de tipos, solo hay un color configurable (no hay colores separados de \"GO\"/\"NO GO\").",
        type: "Color",
        defaultValue: "Verde #22c55e",
        range: SHARED_PALETTE_RANGE,
      },
      {
        label: "Contraste",
        name: "contrastPercent",
        description: SHARED_CONTRAST_DESCRIPTION,
        type: "Número (deslizador, %)",
        defaultValue: "100%",
        range: "10% a 100%, en pasos de 5",
      },
      {
        label: "Mostrar feedback",
        name: "showFeedback",
        description: "Mostrar u ocultar el símbolo de resultado y el tiempo tras cada intento (solo visual).",
        type: "Interruptor",
        defaultValue: "Activado",
        range: "Activado / Desactivado",
      },
    ],
    technical: {
      sourceFile: "src/components/orionPlayV2/exercises/SimpleReactionExercise.tsx",
      extraNotes: [
        "Reutiliza intencionadamente la fila de catálogo de actividades de \"reaction-time\" (Go/No Go) para persistir resultados reales, en vez de tener una fila propia — deuda técnica ya documentada en el código.",
      ],
    },
  },
};
