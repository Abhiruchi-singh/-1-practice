/** Create Campaign — guided tour (es). */
export default {
  next: 'Siguiente',
  back: 'Atrás',
  done: '¡Entendido!',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: '¿Necesitas ayuda? Haz un tour',
  help: {
    stepper: '¿Cómo funcionan estos pasos?',
    template: '¿Cómo elijo un mensaje?',
    contacts: '¿Cómo añado personas?',
    schedule: '¿Cómo funciona la programación?',
    testing: '¿Qué es un mensaje de prueba?',
    launch: '¿Cómo lanzo la campaña?',
    preview: '¿Qué es esta vista previa?',
    searchBar: '¿Cómo funciona la búsqueda?',
    modeToggle: '¿Qué son estas opciones?',
    scheduleOptions: '¿Cuál es la diferencia?',
    variables: '¿Qué son estos campos?',
  },
  steps: {
    stepper: {
      title: 'Tu campaña en 5 pasos fáciles',
      description:
        'Esta barra muestra tu progreso. Cada paso tiene una tarea sencilla: elige tu mensaje, decide quién lo recibe, cuándo enviarlo, pruébalo en tu teléfono y ¡lanza! Puedes hacer clic en cualquier paso para volver y cambiar cosas.',
    },
    template: {
      title: '📝 Paso 1 — Qué enviar',
      description:
        'Aquí eliges el mensaje que quieres enviar. Desplázate por la lista y toca el que te guste. Verás una vista previa en vivo a la derecha mostrando cómo se verá en WhatsApp. Si tu mensaje tiene espacios para rellenar (como un nombre u oferta), escríbelos abajo.',
    },
    contacts: {
      title: '👥 Paso 2 — Quién lo recibe',
      description:
        'Elige las personas que deben recibir tu mensaje. Puedes seleccionar contactos uno por uno de tu lista, o si tienes muchas personas, sube un archivo Excel con todos los números. Usa el botón "All" para filtrar por grupos.',
    },
    schedule: {
      title: '📅 Paso 3 — Cuándo enviar',
      description:
        'Decide cuándo sale tu mensaje. "Enviar ahora" significa que se envía inmediatamente al lanzar. "Programar para después" te permite elegir fecha y hora específicas — ¡perfecto para planificar!',
    },
    testing: {
      title: '📱 Paso 4 — Pruébalo primero',
      description:
        'Antes de enviar a todos, ¡pruébalo en tu propio teléfono! Ingresa tu número de WhatsApp y toca "Enviar prueba". Recibirás exactamente lo que verá tu audiencia. Este paso es opcional — puedes saltarlo si estás seguro.',
    },
    launch: {
      title: '🚀 Paso 5 — Revisa y envía',
      description:
        '¡Casi listo! Dale un nombre a tu campaña (para encontrarla después), verifica el resumen para asegurarte de que todo está bien, y presiona Lanzar. Tus mensajes comenzarán a enviarse de inmediato o en el horario programado.',
    },
    preview: {
      title: '💬 Vista previa del mensaje',
      description:
        'Este mockup de teléfono muestra exactamente cómo aparecerá tu mensaje en WhatsApp. Se actualiza en tiempo real — ¡lo que ves aquí es lo que recibirá tu audiencia!',
    },
    searchBar: {
      title: '🔍 Buscar y filtrar',
      description:
        'Usa esta barra para encontrar rápidamente lo que necesitas. Escribe un nombre o número, usa los botones de grupo para filtrar por equipo o categoría, y usa "Por etiqueta" para filtrar por etiquetas que hayas añadido.',
    },
    modeToggle: {
      title: '📋 Dos formas de añadir personas',
      description:
        '"Seleccionar contactos" te permite elegir personas una por una de tu lista guardada. "Subir Excel" te permite cargar una hoja de cálculo con muchos números — ¡ideal para grandes campañas!',
    },
    scheduleOptions: {
      title: '⏰ Enviar ahora vs Programar',
      description:
        '"Enviar ahora" entrega tu mensaje justo después de lanzar — sin esperas. "Programar para después" te permite elegir una fecha y hora futuras. No se pueden seleccionar fechas pasadas, así tu mensaje siempre sale a tiempo.',
    },
    variables: {
      title: '✏️ Personaliza tu mensaje',
      description:
        'Las variables como {{1}}, {{2}} son marcadores que se reemplazan con datos reales — como el nombre del cliente, un tipo de sesión o un enlace. Por ejemplo, "Hola {{1}}" se convierte en "Hola Rahul" al enviarse. ¡Los mensajes personalizados obtienen más atención y respuestas!',
    },
  },
  variables: {
    badge: 'Personaliza tu mensaje',
    description: 'Rellena los espacios abajo. Cada campo reemplaza un marcador en tu mensaje — como el nombre del cliente, una oferta o un enlace. ¡Esto hace que tu mensaje se sienta personal y obtenga más respuestas!',
    inputHint: 'Escribe lo que debe aparecer en lugar de',
  },
};
