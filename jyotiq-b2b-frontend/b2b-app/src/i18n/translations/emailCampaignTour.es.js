/** Email Create Campaign — guided tour (es). */
export default {
  next: 'Siguiente',
  back: 'Atrás',
  done: '¡Entendido!',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: '¿Necesitas ayuda? Haz el tour',
  floatingTip: 'Pista',
  help: {
    stepper: '¿Cómo funcionan estos pasos?',
    template: '¿Cómo elegir una plantilla?',
    variables: '¿Qué son los campos de combinación?',
    contacts: '¿Cómo añadir destinatarios?',
    searchBar: '¿Cómo funciona la búsqueda?',
    modeToggle: '¿Qué son estas opciones?',
    schedule: '¿Cómo funciona la programación?',
    scheduleOptions: '¿Cuál es la diferencia?',
    testing: '¿Qué es un correo de prueba?',
    launch: '¿Cómo lanzar?',
    preview: '¿Qué es esta vista previa?',
    floating: 'Ayuda: barra de navegación',
  },
  steps: {
    stepper: {
      title: 'Tu campaña de correo en 5 pasos',
      description:
        'Esta barra muestra el progreso. Elige plantilla, destinatarios, horario, envía una prueba y lanza. Haz clic en cualquier paso completado para volver y editar.',
    },
    template: {
      title: 'Paso 1 — Elegir plantilla',
      description:
        'Selecciona una plantilla de tu biblioteca. La vista previa a la derecha se actualiza al instante. Si hay campos como {{name}}, los completarás en la siguiente pantalla.',
    },
    variables: {
      title: 'Paso 1 — Personalizar campos',
      description:
        'Estos valores aplican a todos los correos de la campaña. Los datos por destinatario se pueden añadir en el paso 2 con contactos o Excel.',
    },
    contacts: {
      title: 'Paso 2 — Quién lo recibe',
      description:
        'Solo se muestran contactos con correo. Selecciona de la lista o sube Excel para muchos destinatarios.',
    },
    searchBar: {
      title: 'Buscar contactos',
      description: 'Escribe nombre o correo para encontrar personas rápidamente.',
    },
    modeToggle: {
      title: 'Dos formas de añadir destinatarios',
      description:
        '"Select contacts" elige de la lista. "Upload Excel" importa muchas filas — descarga primero la hoja de ejemplo.',
    },
    schedule: {
      title: 'Paso 3 — Cuándo enviar',
      description:
        'Enviar ahora entrega justo después del lanzamiento. Programar permite elegir fecha y hora.',
    },
    scheduleOptions: {
      title: 'Ahora o programar',
      description:
        '"Send now" envía de inmediato. "Schedule for later" usa la fecha y hora elegidas.',
    },
    testing: {
      title: 'Paso 4 — Probar primero',
      description:
        'Envíate un correo de prueba. Es opcional pero ayuda a verificar asunto y cuerpo.',
    },
    launch: {
      title: 'Paso 5 — Revisar y lanzar',
      description:
        'Pon nombre a la campaña, revisa el resumen y lanza.',
    },
    preview: {
      title: 'Vista previa en vivo',
      description:
        'Mira cómo se ve el correo en escritorio o móvil. Se actualiza al cambiar plantilla o campos.',
    },
    floating: {
      title: 'Navegar la campaña',
      description:
        'Usa Anterior y Continuar entre pasos. Toca Pista para repetir este tour u obtener ayuda.',
    },
  },
};
