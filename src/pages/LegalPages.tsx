import type { SiteSettings } from '../../shared/types.ts';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { usePageSeo } from '../lib/seo.ts';

interface LegalProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function PrivacyPage({ settings }: LegalProps) {
  usePageSeo({
    title: 'Política de Privacidade | Glaucia Freitas',
    description: 'Informações sobre coleta e uso de dados no website oficial da autora Glaucia Freitas.',
    path: '/politica-de-privacidade',
    canonicalBase: settings.canonical_url,
  });

  return (
    <div className="bg-[#FFF9EF] py-16 lg:py-24">
      <div className="mx-auto max-w-[740px] px-5 sm:px-8">
        <h1 className="font-serif text-[clamp(2rem,3.5vw,2.8rem)] font-medium text-[#54205F]">
          Política de Privacidade
        </h1>
        <div className="mt-8 space-y-6 font-sans text-base leading-[1.82] text-[#303033]">
          <p>
            Este site respeita a privacidade de seus visitantes e adota medidas técnicas para
            proteger as informações enviadas voluntariamente por meio do formulário de contato.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            1. Informações coletadas
          </h2>
          <p>
            Apenas os dados preenchidos voluntariamente no formulário de contato (nome, e-mail,
            assunto e mensagem) são registrados para viabilizar o atendimento e retorno.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            2. Uso das informações
          </h2>
          <p>
            As informações recebidas são utilizadas exclusivamente para responder às mensagens
            dos leitores, sem comercialização ou compartilhamento indevido com terceiros.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            3. Links externos
          </h2>
          <p>
            As páginas dos livros podem conter links direcionando para lojas digitais externas,
            como Amazon e Google Play Livros. Cada plataforma possui suas próprias políticas de
            privacidade e termos de uso.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            4. Seus direitos
          </h2>
          <p>
            Você pode solicitar a exclusão ou atualização de dados enviados pelo formulário de
            contato a qualquer momento utilizando a página de contato deste site.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage({ settings }: LegalProps) {
  usePageSeo({
    title: 'Termos de Uso | Glaucia Freitas',
    description: 'Termos e condições de navegação e uso dos conteúdos do site oficial de Glaucia Freitas.',
    path: '/termos-de-uso',
    canonicalBase: settings.canonical_url,
  });

  return (
    <div className="bg-[#FFF9EF] py-16 lg:py-24">
      <div className="mx-auto max-w-[740px] px-5 sm:px-8">
        <h1 className="font-serif text-[clamp(2rem,3.5vw,2.8rem)] font-medium text-[#54205F]">
          Termos de Uso
        </h1>
        <div className="mt-8 space-y-6 font-sans text-base leading-[1.82] text-[#303033]">
          <p>
            O conteúdo disponibilizado neste site tem caráter informativo, reflexivo e editorial,
            com o objetivo de apresentar os livros e artigos da autora Glaucia Freitas.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            1. Propriedade intelectual
          </h2>
          <p>
            Todos os textos, títulos, descrições e materiais publicados pertencem à autora ou
            aos seus respectivos titulares, sendo vedada a reprodução integral sem autorização.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            2. Caráter informativo
          </h2>
          <p>
            Os artigos e reflexões sobre bem-estar, hábitos saudáveis e saúde emocional não
            substituem avaliação, diagnóstico ou acompanhamento por profissionais de saúde
            habilitados.
          </p>
          <h2 className="font-serif text-xl font-medium text-[#54205F] pt-2">
            3. Aquisição de livros
          </h2>
          <p>
            Quando disponibilizados, os links de compra direcionam às lojas digitais externas
            responsáveis pelo processamento do pedido, entrega digital e atendimento comercial.
          </p>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage({ settings, onNavigate }: LegalProps) {
  usePageSeo({
    title: 'Página não encontrada | Glaucia Freitas',
    description: 'A página solicitada não foi encontrada.',
    path: '/404',
    canonicalBase: settings.canonical_url,
    noindex: true,
  });

  return (
    <div className="bg-[#FFF9EF] py-24 lg:py-32">
      <div className="mx-auto max-w-[600px] px-5 sm:px-8 text-center">
        <p className="font-sans text-sm tracking-[0.18em] text-[#557A19] font-medium tabular-nums">
          404
        </p>
        <h1 className="mt-3 font-serif text-[clamp(2rem,4vw,3rem)] font-medium leading-[1.15] text-[#54205F]">
          Página não encontrada
        </h1>
        <BotanicalDivider className="my-7" />
        <p className="font-sans text-base leading-[1.75] text-[#303033]">
          O endereço que você tentou acessar pode ter sido movido ou não existe mais.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center justify-center rounded-[4px] bg-[#54205F] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
          >
            Voltar ao início
          </a>
          <a
            href="/livros"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/livros');
            }}
            className="inline-flex items-center justify-center rounded-[4px] border border-[#78A928] px-6 py-3 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors"
          >
            Ver livros
          </a>
        </div>
      </div>
    </div>
  );
}
