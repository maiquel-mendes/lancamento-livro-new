export interface FormQuestionBlueprint {
  id: string;
  title: string;
  description?: string;
  type: 'TEXT' | 'PARAGRAPH' | 'RADIO';
  required: boolean;
  options?: string[];
}

export interface PreLaunchScriptConfig {
  formTitle: string;
  welcomeText: string;
  thankYouText: string;
  whatsappInviteText: string;
  launchInfoText: string;
  questions: FormQuestionBlueprint[];
}

export type FormatPreference = 'brasilia_fisico' | 'editora_desconto' | 'ambos';
export type InPersonLaunchOption = 'sim' | 'talvez' | 'nao';

export interface ReservationRecord {
  id: string;
  createdAt: string;
  fullName: string;
  email: string;
  whatsapp: string;
  formatPreference: FormatPreference;
  dfRegion: string;
  inPersonLaunch: InPersonLaunchOption;
  quantity: string;
  notes: string;
  syncedToSheetAt?: string;
}

export const FORMAT_LABELS: Record<FormatPreference, string> = {
  brasilia_fisico: 'Livro físico em Brasília-DF (entrega / retirada local)',
  editora_desconto: 'Link com desconto da editora (online / envio nacional)',
  ambos: 'Ambos: físico em Brasília-DF + link com desconto da editora',
};

export const LAUNCH_LABELS: Record<InPersonLaunchOption, string> = {
  sim: 'Sim, desejo participar do lançamento presencial em Brasília-DF',
  talvez: 'Talvez — avise data e local quando confirmados',
  nao: 'Não poderei comparecer presencialmente',
};

export const BOOK_ASSETS = {
  heroBanner: '/assets/optimized/hero-banner.webp',
  cover3D: '/assets/aistudio/Captura_de_tela_2026-11-29_08-47-10_de2b0a3b.png',
  authorHeadshot: '/assets/optimized/author-headshot.webp',
  authorTactical: '/assets/aistudio/Gemini_Generated_Image_r7cz46r7cz46r7cz_742d7790.png',
  fullCoverSpread: '/assets/aistudio/CAPA-COMPLETA4_4c7727e9.jpg',
  bookFront: '/assets/optimized/book-front.webp',
  bookBack: '/assets/optimized/book-back.webp',
  bookSpine: '/assets/optimized/book-spine.webp',
} as const;

export const BOOK_METADATA = {
  title: 'A Ordem no Cárcere',
  subtitle: 'Como o Estado aprendeu a retomar suas prisões',
  kicker: 'Uma história real sobre evolução da intervenção prisional no Brasil',
  pillars: ['Operações', 'Doutrina', 'Liderança', 'Legado'],
  author: 'Maiquel Mendes',
  instagram: '@maiquel.oe21',
  isbn: '978-6-50239-566-0',
  firstPrintPrice: 'R$ 65,00',
  firstPrintPriceLabel: 'Preço especial · 1ª tiragem',
  quote:
    'A prisão não é o fim da linha. É o lugar onde o Estado decide se ainda governa ou se já desistiu.',
  leadIn: [
    'Antes da doutrina havia caos.',
    'Antes da técnica, havia improviso.',
    'Antes da pronta-resposta, havia morte.',
  ],
  synopsis:
    'Este livro revela, pela primeira vez de forma completa, a evolução da intervenção prisional no Brasil — desde o tempo em que o Estado chegava tarde até a construção da doutrina moderna que transformou a forma de controlar, intervir e administrar unidades prisionais em todo o país.',
  highlights: [
    'A criação das unidades especializadas',
    'Os bastidores das maiores crises',
    'Os homens que construíram a doutrina',
    'As operações que mudaram a história',
    'A transformação do sistema prisional',
  ],
  targetAudience: [
    'Policiais penais e todos os operadores de segurança pública',
    'Gestores públicos e estudantes da área de segurança',
    'Quem quer entender a verdadeira realidade do sistema prisional brasileiro',
    'Quem acredita em um Estado forte, técnico e presente',
  ],
  authorBio: [
    'Policial Civil do DF, integrante da Divisão de Operações Especiais (DOE), instrutor e especialista em intervenção tática prisional, armamento e tiro, combate em ambiente confinado e técnicas e tecnologias não letais. São 27 anos de dedicação à segurança pública, tendo passado 16 deles na linha de frente do sistema penitenciário.',
    'Ex-integrante da Diretoria Penitenciária de Operações Especiais (DPOE), ajudou a lapidar a doutrina que hoje é referência nacional, transformando a figura do antigo "carcereiro" no moderno Policial Penal de elite.',
    'Serviu como Secretário Adjunto de Justiça no Rio Grande do Norte, logo após o massacre de Alcaçuz em 2017, e como Secretário Executivo da SAP no Ceará durante a histórica reestruturação do sistema entre 2019 e 2022.',
  ],
} as const;

export const DEFAULT_SCRIPT_CONFIG: PreLaunchScriptConfig = {
  formTitle: 'Pré-Lançamento Oficial — Livro "A Ordem no Cárcere" | Maiquel Mendes',
  welcomeText: `Antes da doutrina havia caos. Antes da técnica, havia improviso.

Você está na lista prioritária de pré-lançamento do livro "A Ordem no Cárcere: Como o Estado aprendeu a retomar suas prisões", escrito por Maiquel Mendes — um relato histórico e visceral sobre a evolução da intervenção prisional no Brasil, seus bastidores operacionais e a consolidação da doutrina moderna.

Reserve logo o seu exemplar preenchendo este formulário rápido (menos de 1 minuto). Ao se cadastrar, você garante prioridade para:
• Receber o livro físico em Brasília-DF (com entrega ou retirada local programada);
• Ou receber em primeira mão o link exclusivo com desconto de pré-venda direto da editora (envio para todo o Brasil);
• Além de confirmar seu interesse no evento presencial de lançamento e sessão de autógrafos em Brasília-DF.

Preencha seus dados abaixo para garantir sua vaga na primeira tiragem.`,
  thankYouText: `Reserva registrada com sucesso! Muito obrigado pelo seu interesse em "A Ordem no Cárcere".

Sua pré-inscrição já está garantida em nossa lista prioritária de lançamento.

Próximos passos:
• Se você escolheu o livro físico em Brasília-DF: nossa equipe entrará em contato pelo WhatsApp informado assim que os exemplares da primeira tiragem estiverem liberados para entrega ou retirada.
• Se você escolheu o link com desconto da editora (compra online): enviaremos o cupom e o link oficial de compra diretamente no seu e-mail e WhatsApp na abertura das vendas.
• Se você marcou interesse no lançamento presencial: você receberá o convite oficial com data, horário e local da noite de autógrafos com Maiquel Mendes em Brasília-DF.

Acompanhe os bastidores pelo Instagram @maiquel.oe21. Nos vemos em breve!`,
  whatsappInviteText: `Olá! Estou abrindo a lista de pré-lançamento do meu livro *"A Ordem no Cárcere: Como o Estado aprendeu a retomar suas prisões"*.

Quem se cadastrar agora tem prioridade para receber o livro físico em Brasília-DF, acessar o link com desconto direto da editora ou confirmar presença no lançamento presencial com autógrafos.

Reserve o seu em menos de 1 minuto pelo formulário oficial:`,
  launchInfoText: 'Brasília-DF · Sessão de autógrafos e bate-papo com o autor (data e local enviados aos inscritos)',
  questions: [
    {
      id: 'full_name',
      title: 'Nome completo',
      description: 'Como você gostaria de ser identificado na lista de reserva (e na dedicatória, caso opte pelo exemplar físico).',
      type: 'TEXT',
      required: true,
    },
    {
      id: 'email',
      title: 'E-mail principal',
      description: 'Utilizaremos este e-mail para enviar o link com desconto da editora e o convite oficial do lançamento.',
      type: 'TEXT',
      required: true,
    },
    {
      id: 'whatsapp',
      title: 'WhatsApp (com DDD)',
      description: 'Ex.: (61) 99999-9999 — para avisos prioritários de entrega em Brasília-DF e envio do link promocional.',
      type: 'TEXT',
      required: true,
    },
    {
      id: 'format_preference',
      title: 'Como você prefere adquirir seu exemplar no pré-lançamento?',
      description: 'Escolha a modalidade que melhor atende você para organizarmos a primeira tiragem e os envios.',
      type: 'RADIO',
      required: true,
      options: [
        'Receber o livro físico em Brasília-DF (entrega ou retirada local)',
        'Receber o link com desconto para comprar online direto da editora',
        'Quero os dois: exemplar físico em Brasília-DF e link com desconto da editora',
      ],
    },
    {
      id: 'df_region',
      title: 'Se escolheu entrega física em Brasília-DF, qual sua Região Administrativa (RA) ou bairro?',
      description: 'Ex.: Asa Sul, Águas Claras, Taguatinga, Guará, Sobradinho, Lago Sul. (Deixe em branco se optou apenas pelo link online).',
      type: 'TEXT',
      required: false,
    },
    {
      id: 'in_person_launch',
      title: 'Você deseja participar do evento presencial de lançamento em Brasília-DF?',
      description: 'Encontro presencial com apresentação da obra, bate-papo e sessão de autógrafos com Maiquel Mendes.',
      type: 'RADIO',
      required: true,
      options: [
        'Sim, desejo participar do lançamento presencial em Brasília-DF',
        'Talvez — me envie data e local quando estiverem confirmados',
        'Não poderei comparecer presencialmente',
      ],
    },
    {
      id: 'quantity',
      title: 'Quantos exemplares você pretende reservar?',
      description: 'Ajuda a dimensionar o lote inicial de pré-venda.',
      type: 'RADIO',
      required: false,
      options: [
        '1 exemplar',
        '2 exemplares',
        '3 a 5 exemplares',
        'Mais de 5 exemplares (equipe / unidade / presente)',
      ],
    },
    {
      id: 'notes',
      title: 'Nome para dedicatória ou observação (opcional)',
      description: 'Se desejar o livro autografado para alguém específico ou tiver alguma dúvida, escreva aqui.',
      type: 'PARAGRAPH',
      required: false,
    },
  ],
};

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'pre-launch-charge',
    question: 'A reserva no pré-lançamento gera alguma cobrança agora?',
    answer:
      'Não. O preenchimento do formulário apenas garante seu nome na lista prioritária da primeira tiragem, sem nenhum pagamento antecipado. Você será avisado por WhatsApp e e-mail assim que os exemplares forem liberados ou o link promocional da editora entrar no ar.',
  },
  {
    id: 'brasilia-delivery',
    question: 'Como funciona a entrega ou retirada do livro físico em Brasília-DF?',
    answer:
      'Para quem reside ou atua no Distrito Federal, organizaremos entrega local programada ou retirada presencial em pontos definidos em Brasília-DF — além da opção de retirar diretamente no evento de lançamento com autógrafo. Informar sua Região Administrativa agiliza o atendimento.',
  },
  {
    id: 'outside-df',
    question: 'Moro fora de Brasília-DF. Como posso adquirir o livro com desconto?',
    answer:
      'Ao marcar a opção do link com desconto da editora (ou "Quero ambos"), enviaremos em primeira mão para o seu e-mail e WhatsApp o link oficial de pré-venda direto da editora, válido para compra online do livro físico com envio para todo o Brasil.',
  },
  {
    id: 'launch-event',
    question: 'Quando e onde acontecerá o lançamento presencial em Brasília-DF?',
    answer:
      'A data, o horário e o local da noite de lançamento, bate-papo e sessão de autógrafos com Maiquel Mendes em Brasília-DF estão em definição final. Quem selecionar "Sim" ou "Talvez" no formulário receberá o convite oficial com antecedência.',
  },
  {
    id: 'autograph',
    question: 'Posso solicitar dedicatória nominal no meu exemplar?',
    answer:
      'Sim. Para reservas do exemplar físico em Brasília-DF ou retirada no lançamento presencial, basta informar o nome desejado para a dedicatória no campo de observações do formulário.',
  },
  {
    id: 'bulk-orders',
    question: 'É possível reservar vários exemplares para equipes ou unidades?',
    answer:
      'Sim. No campo de quantidade do formulário você pode selecionar de 2 a 5 exemplares ou indicar "Mais de 5 exemplares" para que nossa equipe combine condições especiais de entrega para grupos e instituições.',
  },
];

