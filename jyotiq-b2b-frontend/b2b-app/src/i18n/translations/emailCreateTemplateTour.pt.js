/** Create Email Template page — guided tour (pt). */
export default {
  next: 'Próximo',
  back: 'Voltar',
  done: 'Concluir',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Dicas rápidas desta página',
  help: {
    details: 'Ajuda: nome e assunto',
    body: 'Ajuda: corpo do e-mail',
    preview: 'Ajuda: pré-visualização ao vivo',
  },
  steps: {
    details: {
      title: '1. Nome e assunto',
      description:
        'Dê um nome interno ao modelo (só você vê na lista) e o assunto que os destinatários veem na caixa de entrada. Ex.: order_confirmation — assunto: Seu pedido está a caminho!',
    },
    body: {
      title: '2. Escreva o e-mail',
      description:
        'Componha a mensagem com negrito, listas e links. Use + Add variable para personalizar cada destinatário. Toque em “How to use variable?” para um guia visual.',
    },
    preview: {
      title: '3. Pré-visualização ao vivo',
      description:
        'Veja o layout em desktop ou mobile enquanto digita. A pré-visualização atualiza na hora.',
    },
  },
};
