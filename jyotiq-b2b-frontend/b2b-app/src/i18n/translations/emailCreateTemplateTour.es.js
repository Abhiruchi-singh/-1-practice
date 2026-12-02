/** Create Email Template page — guided tour (es). */
export default {
  next: 'Siguiente',
  back: 'Atrás',
  done: 'Listo',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Consejos rápidos de esta página',
  help: {
    details: 'Ayuda: nombre y asunto',
    body: 'Ayuda: cuerpo del correo',
    preview: 'Ayuda: vista previa en vivo',
  },
  steps: {
    details: {
      title: '1. Nombre y asunto',
      description:
        'Pon un nombre interno a la plantilla (solo tú lo ves en la lista) y el asunto que verán los destinatarios. Ej.: order_confirmation — asunto: ¡Tu pedido está en camino!',
    },
    body: {
      title: '2. Escribe el correo',
      description:
        'Redacta el mensaje con negrita, listas y enlaces. Usa + Add variable para personalizar cada destinatario. Pulsa “How to use variable?” para una guía visual.',
    },
    preview: {
      title: '3. Vista previa en vivo',
      description:
        'Mira el diseño en escritorio o móvil mientras escribes. La vista previa se actualiza al instante.',
    },
  },
};
