import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import type { SiteSettings } from '../../shared/types.ts';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { usePageSeo } from '../lib/seo.ts';

interface AboutPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function AboutPage({ settings, onNavigate }: AboutPageProps) {
  const jsonLd = useMemo(() => {
    const base = settings.canonical_url.replace(/\/+$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Glaucia Freitas',
        url: `${base}/sobre-glaucia-freitas`,
        description: settings.institutional_description,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Sobre a autora',
            item: `${base}/sobre-glaucia-freitas`,
          },
        ],
      },
    ];
  }, [settings]);

  usePageSeo({
    title: 'Sobre Glaucia Freitas | Autora',
    description:
      'Glaucia Freitas é autora de livros voltados ao desenvolvimento pessoal, ao bem-estar e à qualidade de vida.',
    path: '/sobre-glaucia-freitas',
    canonicalBase: settings.canonical_url,
    ogType: 'profile',
    ogImage: settings.author_photo_url,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="bg-[#FFF9EF]">
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
          <nav aria-label="Caminho de navegação" className="text-xs text-[#5E5C63] mb-10">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="hover:text-[#54205F] transition-colors"
            >
              Início
            </a>
            <span className="mx-2 text-[#78A928]" aria-hidden="true">
              /
            </span>
            <span className="text-[#54205F] font-medium">Sobre a autora</span>
          </nav>

          <div
            className={
              settings.author_photo_url
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start'
                : 'max-w-[740px]'
            }
          >
            {settings.author_photo_url && (
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-[6px] bg-[#F0E2F1] aspect-[3/4] shadow-[0_14px_34px_-18px_rgba(84,32,95,0.22)]">
                  <SafeImage
                    src={settings.author_photo_url}
                    alt="Fotografia oficial de Glaucia Freitas"
                    fallbackLabel="Glaucia Freitas"
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}

            <div className={settings.author_photo_url ? 'lg:col-span-7' : ''}>
              <h1 className="font-serif text-[clamp(2.15rem,4vw,3.2rem)] font-medium leading-[1.14] text-[#54205F]">
                Sobre Glaucia Freitas
              </h1>

              <div className="mt-8 space-y-6 font-sans text-base sm:text-[17px] leading-[1.85] text-[#303033] max-w-[60ch]">
                <p>
                  Glaucia Freitas é autora de livros voltados ao desenvolvimento pessoal, ao
                  bem-estar e à qualidade de vida.
                </p>
                <p>
                  Suas publicações exploram temas importantes da vida cotidiana, como hábitos
                  saudáveis, equilíbrio emocional, autoconhecimento e propósito.
                </p>
                <p>
                  Por meio de uma linguagem acessível e de propostas práticas, seus livros
                  convidam os leitores a refletir sobre suas escolhas e desenvolver uma
                  relação mais consciente consigo mesmos e com o mundo ao redor.
                </p>
              </div>

              <BotanicalDivider className="my-12 justify-start" />

              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="/livros"
                  onClick={(e) => handleLink(e, '/livros')}
                  className="inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
                >
                  Conheça os livros
                  <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                </a>
                <a
                  href="/artigos"
                  onClick={(e) => handleLink(e, '/artigos')}
                  className="inline-flex items-center justify-center rounded-[4px] border border-[#78A928] px-6 py-3 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors"
                >
                  Ler artigos
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
