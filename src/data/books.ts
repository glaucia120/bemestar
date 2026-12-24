import type { Book } from '../../shared/types.ts';

const INITIAL_TIMESTAMP = '2026-03-10T12:00:00.000Z';

export const INITIAL_BOOKS: Book[] = [
  {
    id: 'book-emagreca',
    title: 'Emagreça de uma Vez por Todas',
    subtitle: 'Estratégias realistas para emagrecer sem sofrimento e sem culpa.',
    slug: 'emagreca-de-uma-vez-por-todas',
    category: 'Emagrecimento consciente',
    short_description:
      'Uma abordagem realista para compreender o processo de emagrecimento e construir hábitos saudáveis, respeitando seu ritmo e sua rotina.',
    commercial_description:
      'Emagrecer não precisa ser uma jornada marcada por culpa, sofrimento ou cobranças constantes. Este livro apresenta uma abordagem realista para compreender o processo de emagrecimento e desenvolver hábitos mais saudáveis, respeitando seu ritmo e sua realidade.',
    content_presentation:
      'Ao longo das páginas, a leitura convida a observar a relação com a alimentação, a rotina e as escolhas diárias de forma gentil e consistente. Em vez de propostas extremas ou soluções imediatas, o livro oferece reflexões e orientações práticas que ajudam a transformar pequenas decisões em mudanças duradouras.',
    themes: [
      'Emagrecimento consciente',
      'Hábitos saudáveis',
      'Relação equilibrada com a alimentação',
      'Constância',
      'Qualidade de vida',
    ],
    target_audience: [
      'Pessoas que desejam desenvolver uma relação mais tranquila e consciente com a alimentação.',
      'Leitores cansados de ciclos de restrição severa e cobrança excessiva.',
      'Quem busca construir hábitos possíveis de manter na rotina real.',
    ],
    reading_benefits: [
      'Mais clareza sobre os fatores cotidianos que influenciam os hábitos alimentares.',
      'Estímulo à construção gradual de constância, sem rigidez desnecessária.',
      'Reflexões práticas para alinhar autocuidado e qualidade de vida.',
    ],
    cover_url: 'https://ik.imagekit.io/l1iymticx/Glaucia/1-emagrecer-livro-600.jpg',
    cover_theme: 'forest',
    amazon_url: '',
    google_play_url: '',
    display_order: 1,
    status: 'published',
    created_at: INITIAL_TIMESTAMP,
    updated_at: INITIAL_TIMESTAMP,
  },
  {
    id: 'book-ansiedade',
    title: 'Acalme a Ansiedade',
    subtitle: 'Um guia prático para encontrar paz interior e retomar o controle da sua vida.',
    slug: 'acalme-a-ansiedade',
    category: 'Saúde emocional',
    short_description:
      'Reflexões e orientações práticas para compreender melhor as emoções e cultivar tranquilidade em meio ao ritmo acelerado do dia a dia.',
    commercial_description:
      'Quando a mente não desacelera, até os momentos mais simples podem se tornar difíceis. Este livro apresenta reflexões e orientações práticas para compreender melhor as emoções, desenvolver o autoconhecimento e cultivar uma relação mais equilibrada com os pensamentos e sentimentos.',
    content_presentation:
      'Com linguagem acolhedora e direta, a obra aborda situações comuns da rotina em que a inquietação mental se faz presente. Cada capítulo propõe pausas conscientes e caminhos acessíveis para organizar os pensamentos, reconhecer sinais de desgaste emocional e fortalecer o equilíbrio interior.',
    themes: [
      'Ansiedade',
      'Autoconhecimento',
      'Tranquilidade interior',
      'Equilíbrio emocional',
      'Práticas para o cotidiano',
    ],
    target_audience: [
      'Leitores que sentem a mente frequentemente agitada e desejam desacelerar.',
      'Pessoas interessadas em compreender melhor os próprios pensamentos e emoções.',
      'Quem procura práticas simples de pausa e presença para o dia a dia.',
    ],
    reading_benefits: [
      'Olhar mais atento sobre gatilhos e padrões emocionais cotidianos.',
      'Convite à criação de pequenas pausas de calma e autoconhecimento.',
      'Abordagem respeitosa que valoriza o equilíbrio emocional como prática contínua.',
    ],
    cover_url: 'https://ik.imagekit.io/l1iymticx/Glaucia/2-ansiedade-livro-600.jpg',
    cover_theme: 'navy',
    amazon_url: '',
    google_play_url: '',
    display_order: 2,
    status: 'published',
    created_at: INITIAL_TIMESTAMP,
    updated_at: INITIAL_TIMESTAMP,
  },
  {
    id: 'book-bem-estar',
    title: 'Bem-Estar Integrativo (Visão Holística)',
    subtitle: 'O caminho para uma vida equilibrada e com propósito.',
    slug: 'bem-estar-integrativo',
    category: 'Bem-estar integral',
    short_description:
      'Uma jornada estruturada em cinco pilares essenciais — propósito, conexão, presença, ritmo e ambiente — e um plano de 21 dias de integração.',
    commercial_description:
      'Uma vida equilibrada não depende de uma única mudança, mas da maneira como diferentes áreas da nossa existência se conectam. Este livro apresenta cinco pilares fundamentais: propósito, conexão, presença, ritmo e ambiente.',
    content_presentation:
      'A proposta convida o leitor a enxergar o cuidado consigo de forma ampla, observando como o propósito orienta as escolhas, como as conexões nutrem a jornada, como a presença transforma o cotidiano, como o ritmo respeita os limites pessoais e como o ambiente influencia o estado interior. Ao final, um plano de 21 dias de integração auxilia a colocar essas reflexões em prática com leveza.',
    themes: [
      'Propósito',
      'Conexão',
      'Presença',
      'Ritmo',
      'Ambiente',
      'Autoconhecimento',
      'Plano de 21 dias de integração',
    ],
    target_audience: [
      'Pessoas que desejam cuidar da vida de forma integral, além de hábitos isolados.',
      'Leitores que buscam alinhar rotina, ambiente, relações e propósito pessoal.',
      'Quem aprecia uma jornada estruturada para experimentar novas práticas aos poucos.',
    ],
    reading_benefits: [
      'Visão integrada das áreas que sustentam o bem-estar no cotidiano.',
      'Organização clara em cinco pilares fáceis de retomar e revisar.',
      'Roteiro gradual de 21 dias para experimentar mudanças no próprio ritmo.',
    ],
    cover_url: 'https://ik.imagekit.io/l1iymticx/Glaucia/3-bem-estar-integrativo-livro-600.jpg',
    cover_theme: 'sage',
    amazon_url: '',
    google_play_url: '',
    display_order: 3,
    status: 'published',
    created_at: INITIAL_TIMESTAMP,
    updated_at: INITIAL_TIMESTAMP,
  },
];
