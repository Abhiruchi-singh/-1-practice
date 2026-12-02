/** Email Create Campaign — guided tour (pt). */
export default {
  next: 'Próximo',
  back: 'Voltar',
  done: 'Entendi!',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Precisa de ajuda? Faça o tour',
  floatingTip: 'Dica',
  help: {
    stepper: 'Como funcionam estas etapas?',
    template: 'Como escolher um modelo?',
    variables: 'O que são campos de mesclagem?',
    contacts: 'Como adicionar destinatários?',
    searchBar: 'Como funciona a pesquisa?',
    modeToggle: 'O que são estas opções?',
    schedule: 'Como funciona o agendamento?',
    scheduleOptions: 'Qual é a diferença?',
    testing: 'O que é um e-mail de teste?',
    launch: 'Como lançar?',
    preview: 'O que é esta pré-visualização?',
    floating: 'Ajuda: barra de navegação',
  },
  steps: {
    stepper: {
      title: 'Sua campanha de e-mail em 5 etapas',
      description:
        'Esta barra mostra o progresso. Escolha o modelo, os destinatários, o horário, envie um teste e lance. Clique em qualquer etapa concluída para voltar e editar.',
    },
    template: {
      title: 'Etapa 1 — Escolher modelo',
      description:
        'Selecione um modelo da sua biblioteca. A pré-visualização à direita atualiza na hora. Se houver campos como {{name}}, você os preencherá na próxima tela.',
    },
    variables: {
      title: 'Etapa 1 — Personalizar campos',
      description:
        'Estes valores valem para todos os e-mails da campanha. Detalhes por destinatário podem ser adicionados na etapa 2 via contatos ou Excel.',
    },
    contacts: {
      title: 'Etapa 2 — Quem recebe',
      description:
        'Só aparecem contatos com e-mail. Selecione na lista ou use upload Excel em massa.',
    },
    searchBar: {
      title: 'Pesquisar contatos',
      description: 'Digite nome ou e-mail para encontrar pessoas rapidamente.',
    },
    modeToggle: {
      title: 'Duas formas de adicionar destinatários',
      description:
        '"Select contacts" escolhe da lista. "Upload Excel" importa muitas linhas — baixe a planilha de exemplo primeiro.',
    },
    schedule: {
      title: 'Etapa 3 — Quando enviar',
      description:
        'Enviar agora entrega logo após o lançamento. Agendar permite escolher data e hora.',
    },
    scheduleOptions: {
      title: 'Agora ou agendar',
      description:
        '"Send now" envia imediatamente. "Schedule for later" usa a data e hora escolhidas.',
    },
    testing: {
      title: 'Etapa 4 — Testar antes',
      description:
        'Envie um e-mail de teste para você. Opcional, mas ajuda a verificar assunto e corpo.',
    },
    launch: {
      title: 'Etapa 5 — Revisar e lançar',
      description:
        'Nomeie a campanha, revise o resumo e lance.',
    },
    preview: {
      title: 'Pré-visualização ao vivo',
      description:
        'Veja como o e-mail aparece no desktop ou no celular. Atualiza ao mudar o modelo ou os campos.',
    },
    floating: {
      title: 'Navegar na campanha',
      description:
        'Use Anterior e Continuar entre etapas. Toque em Dica para repetir este tour ou obter ajuda.',
    },
  },
};
