/** Create WhatsApp Message Template page — guided tour (pt). */
export default {
  next: 'Seguinte',
  back: 'Voltar',
  done: 'Concluir',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Dicas rápidas para esta página',
  help: {
    header: 'Ajuda: foto ou título acima',
    body: 'Ajuda: texto da mensagem WhatsApp',
    footer: 'Ajuda: linha inferior',
    buttons: 'Ajuda: botões para tocar',
    review: 'Ajuda: nome e definições',
    preview: 'Ajuda: pré-visualização',
  },
  steps: {
    review: {
      title: '1. Nome da sua mensagem WhatsApp',
      description:
        'Escolha um nome curto só para a sua lista — os clientes não o veem. Exemplo: lembrete_visita. Use letras minúsculas e underscores (a_z).',
    },
    header: {
      title: '2. Foto ou título em cima (opcional)',
      description:
        'Escolha None se só quiser texto. Ou adicione foto, vídeo, PDF ou uma linha de título. Exemplo: logótipo da clínica acima de “A sua consulta está confirmada”.',
    },
    body: {
      title: '3. Escreva o que os clientes vão ler',
      description:
        'Escreva aqui a mensagem WhatsApp — como num chat normal. Exemplo: “Olá Ana, a visita ao imóvel é amanhã às 16h.” Opcional: + Variable para personalizar com {{name}} ou {{city}}.',
    },
    footer: {
      title: '4. Linha pequena em baixo (opcional)',
      description:
        'Uma linha curta sob a mensagem, por exemplo “Powered by Your Brand”. Pode manter a predefinição ou alterar mais tarde.',
    },
    buttons: {
      title: '5. Botões para o cliente tocar (opcional)',
      description:
        'Até 3 botões — por exemplo “Marcar agora”, “Ligar” ou “Tenho interesse”. O WhatsApp permite no máximo 3 botões por mensagem.',
    },
    preview: {
      title: '6. Veja como no WhatsApp real',
      description:
        'Este telemóvel mostra como a mensagem pode ficar enquanto escreve. Atualiza com texto, fotos, rodapé e botões.',
    },
  },
};
