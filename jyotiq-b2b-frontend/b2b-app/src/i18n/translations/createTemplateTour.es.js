/** Create WhatsApp Message Template page — guided tour (es). */
export default {
  next: 'Siguiente',
  back: 'Atrás',
  done: 'Listo',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Consejos rápidos para esta página',
  help: {
    header: 'Ayuda: foto o título arriba',
    body: 'Ayuda: texto del mensaje de WhatsApp',
    footer: 'Ayuda: línea inferior',
    buttons: 'Ayuda: botones para pulsar',
    review: 'Ayuda: nombre y ajustes',
    preview: 'Ayuda: vista previa',
  },
  steps: {
    review: {
      title: '1. Nombre de su mensaje de WhatsApp',
      description:
        'Elija un nombre corto solo para su lista — no lo ven los clientes. Ejemplo: visita_propiedad. Use letras minúsculas y guiones bajos (a_z).',
    },
    header: {
      title: '2. Foto o título arriba (opcional)',
      description:
        'Elija None si solo quiere texto. O añada foto, video, PDF o una línea de título. Ejemplo: logo del negocio sobre “Su cita está confirmada”.',
    },
    body: {
      title: '3. Escriba lo que leerán los clientes',
      description:
        'Escriba aquí el mensaje de WhatsApp — como un chat normal. Ejemplo: “Hola Rahul, la visita al piso es mañana a las 4 PM.” Opcional: + Variable para personalizar con {{name}} o {{city}}.',
    },
    footer: {
      title: '4. Línea pequeña abajo (opcional)',
      description:
        'Una línea corta bajo el mensaje, por ejemplo “Powered by Your Brand”. Puede mantener la predeterminada o cambiarla después.',
    },
    buttons: {
      title: '5. Botones que el cliente puede pulsar (opcional)',
      description:
        'Hasta 3 botones — por ejemplo “Reservar”, “Llamar” o “Sí, me interesa”. WhatsApp permite como máximo 3 botones por mensaje.',
    },
    preview: {
      title: '6. Véalo como WhatsApp real',
      description:
        'Este teléfono muestra cómo puede verse el mensaje mientras escribe. Se actualiza con texto, fotos, pie y botones.',
    },
  },
};
