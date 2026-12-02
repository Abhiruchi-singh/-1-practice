/** Create Campaign — guided tour (pt). */
export default {
  next: 'Próximo',
  back: 'Voltar',
  done: 'Entendi!',
  progress: '{{current}} de {{total}}',
  guidedTourTitle: 'Precisa de ajuda? Faça um tour',
  help: {
    stepper: 'Como funcionam estas etapas?',
    template: 'Como escolho uma mensagem?',
    contacts: 'Como adiciono pessoas?',
    schedule: 'Como funciona o agendamento?',
    testing: 'O que é uma mensagem de teste?',
    launch: 'Como lanço a campanha?',
    preview: 'O que é esta pré-visualização?',
    searchBar: 'Como funciona a pesquisa?',
    modeToggle: 'O que são estas opções?',
    scheduleOptions: 'Qual é a diferença?',
    variables: 'O que são estes campos?',
  },
  steps: {
    stepper: {
      title: 'Sua campanha em 5 passos fáceis',
      description:
        'Esta barra mostra seu progresso. Cada passo tem uma tarefa simples: escolha sua mensagem, decida quem recebe, quando enviar, teste no seu telefone e lance! Pode clicar em qualquer passo para voltar e alterar.',
    },
    template: {
      title: '📝 Passo 1 — O que enviar',
      description:
        'Aqui escolhe a mensagem que quer enviar. Percorra a lista e toque na que gostar. Verá uma pré-visualização ao vivo à direita mostrando como ficará no WhatsApp. Se a mensagem tiver espaços para preencher (como nome ou oferta), escreva-os abaixo.',
    },
    contacts: {
      title: '👥 Passo 2 — Quem recebe',
      description:
        'Escolha as pessoas que devem receber a mensagem. Pode selecionar contactos um a um da sua lista, ou se tiver muitas pessoas, faça upload de um ficheiro Excel com todos os números. Use o botão "Todos" para filtrar por grupos.',
    },
    schedule: {
      title: '📅 Passo 3 — Quando enviar',
      description:
        'Decida quando a mensagem sai. "Enviar agora" significa que é enviada imediatamente ao lançar. "Agendar para depois" permite escolher data e hora específicas — perfeito para planear!',
    },
    testing: {
      title: '📱 Passo 4 — Experimente primeiro',
      description:
        'Antes de enviar para todos, experimente no seu próprio telefone! Insira o seu número de WhatsApp e toque em "Enviar teste". Receberá exatamente o que a sua audiência verá. Este passo é opcional — pode saltá-lo se tiver certeza.',
    },
    launch: {
      title: '🚀 Passo 5 — Reveja e envie',
      description:
        'Quase lá! Dê um nome à sua campanha (para encontrá-la depois), verifique o resumo para ter certeza de que tudo está correto, e pressione Lançar. As mensagens começarão a ser enviadas imediatamente ou no horário agendado.',
    },
    preview: {
      title: '💬 Pré-visualização da mensagem',
      description:
        'Este mockup de telefone mostra exatamente como a sua mensagem aparecerá no WhatsApp. Atualiza em tempo real — o que vê aqui é o que a sua audiência receberá!',
    },
    searchBar: {
      title: '🔍 Pesquisar e filtrar',
      description:
        'Use esta barra para encontrar rapidamente o que precisa. Escreva um nome ou número, use os botões de grupo para filtrar por equipa ou categoria, e use "Por etiqueta" para filtrar por etiquetas que adicionou.',
    },
    modeToggle: {
      title: '📋 Duas formas de adicionar pessoas',
      description:
        '"Selecionar contactos" permite escolher pessoas uma a uma da sua lista guardada. "Carregar Excel" permite fazer upload de uma folha de cálculo com muitos números — ideal para grandes campanhas!',
    },
    scheduleOptions: {
      title: '⏰ Enviar agora vs Agendar',
      description:
        '"Enviar agora" entrega a mensagem logo após lançar — sem esperas. "Agendar para depois" permite escolher uma data e hora futuras. Datas passadas não podem ser selecionadas, para que a mensagem saia sempre a tempo.',
    },
    variables: {
      title: '✏️ Personalize a sua mensagem',
      description:
        'Variáveis como {{1}}, {{2}} são marcadores que são substituídos por detalhes reais — como o nome do cliente, um tipo de sessão ou um link. Por exemplo, "Olá {{1}}" torna-se "Olá Rahul" ao ser enviado. Mensagens personalizadas recebem mais atenção e respostas!',
    },
  },
  variables: {
    badge: 'Personalize a sua mensagem',
    description: 'Preencha os espaços abaixo. Cada campo substitui um marcador na sua mensagem — como o nome do cliente, uma oferta ou um link. Isto faz a sua mensagem parecer pessoal e obter mais respostas!',
    inputHint: 'Escreva o que deve aparecer no lugar de',
  },
};
