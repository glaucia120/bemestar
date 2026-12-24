import type { Category } from '../../shared/types.ts';

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-emagrecimento',
    name: 'Emagrecimento e Hábitos Saudáveis',
    slug: 'emagrecimento-e-habitos-saudaveis',
    description:
      'Reflexões e práticas acessíveis para cultivar constância, alimentação equilibrada e cuidado sem culpa.',
    image_url: '/src/assets/images/category_healthy_habits_1798147553737.jpg',
    display_order: 1,
  },
  {
    id: 'cat-ansiedade',
    name: 'Ansiedade e Saúde Emocional',
    slug: 'ansiedade-e-saude-emocional',
    description:
      'Caminhos para desacelerar a mente, reconhecer emoções e construir serenidade no cotidiano.',
    image_url: '/src/assets/images/category_emotional_health_1798147554056.jpg',
    display_order: 2,
  },
  {
    id: 'cat-bem-estar',
    name: 'Bem-Estar e Qualidade de Vida',
    slug: 'bem-estar-e-qualidade-de-vida',
    description:
      'Um olhar integrado sobre ritmo, presença, ambiente e escolhas que sustentam uma vida equilibrada.',
    image_url: '/src/assets/images/category_holistic_wellbeing_1798147554480.jpg',
    display_order: 3,
  },
  {
    id: 'cat-autoconhecimento',
    name: 'Autoconhecimento e Desenvolvimento Pessoal',
    slug: 'autoconhecimento-e-desenvolvimento-pessoal',
    description:
      'Ideias e exercícios de reflexão para alinhar hábitos, propósito e escolhas conscientes.',
    image_url: '/src/assets/images/category_self_knowledge_1798147555421.jpg',
    display_order: 4,
  },
];
