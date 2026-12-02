/** Send Email page — guided tour (es). */
export default {
  next: 'Siguiente',
  back: 'Atrás',
  done: 'Listo',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Ayuda — cómo enviar correo',
  floatingTip: 'Ayuda',
  help: {
    recipient: 'Ayuda: destinatario',
    template: 'Ayuda: elegir plantilla',
    merge: 'Ayuda: campos de combinación',
    send: 'Ayuda: botón enviar',
  },
  steps: {
    recipient: {
      title: '1. ¿Quién recibe este correo?',
      description:
        'Introduce el nombre y el correo del destinatario. Solo se usan en este envío — no se guardan en la lista de contactos.',
    },
    template: {
      title: '2. Elige una plantilla',
      description:
        'Elige entre tus plantillas guardadas. Cada tarjeta muestra el asunto y cuántos campos de combinación usa. Usa la búsqueda para encontrarla rápido.',
    },
    merge: {
      title: '3. Completa los campos de combinación',
      description:
        'Las plantillas con {{name}} necesitan un valor para este destinatario. Rellena todos — se sustituyen en el asunto y el cuerpo al enviar.',
    },
    send: {
      title: '4. Envía cuando esté listo',
      description:
        'Usa el botón flotante Enviar abajo. Se activa cuando destinatario, plantilla y campos están completos. Toca Ayuda para repetir el tour.',
    },
  },
};
