/** Send Email page — guided tour (pt). */
export default {
  next: 'Próximo',
  back: 'Voltar',
  done: 'Concluir',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Dica — como enviar e-mail',
  floatingTip: 'Dica',
  help: {
    recipient: 'Ajuda: destinatário',
    template: 'Ajuda: escolher modelo',
    merge: 'Ajuda: campos de mesclagem',
    send: 'Ajuda: botão enviar',
  },
  steps: {
    recipient: {
      title: '1. Quem recebe este e-mail?',
      description:
        'Informe o nome e o e-mail do destinatário. Usados apenas neste envio — não são salvos na lista de contatos.',
    },
    template: {
      title: '2. Escolha um modelo',
      description:
        'Selecione entre seus modelos salvos. Cada cartão mostra o assunto e quantos campos de mesclagem usa. Use a busca para encontrar rápido.',
    },
    merge: {
      title: '3. Preencha os campos de mesclagem',
      description:
        'Modelos com {{name}} precisam de um valor para este destinatário. Preencha todos — são inseridos no assunto e no corpo ao enviar.',
    },
    send: {
      title: '4. Envie quando estiver pronto',
      description:
        'Use o botão flutuante Enviar na parte inferior. Ele ativa quando destinatário, modelo e campos estão completos. Toque em Dica para repetir o tour.',
    },
  },
};
