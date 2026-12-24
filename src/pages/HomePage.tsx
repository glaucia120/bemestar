import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import type { Article, Book, Category, SiteSettings } from '../../shared/types.ts';
import { formatDatePtBr } from '../../shared/types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { usePageSeo } from '../lib/seo.ts';

interface HomePageProps {
  settings: SiteSettings;
  books: Book[];
  categories: Category[];
  recentArticles: Article[];
  onNavigate: (path: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_mountains_nature_1798147553005.jpg';

export function HomePage({
  settings,
  books,
  categories,
  recentArticles,
  onNavigate,
}: HomePageProps) {
  const jsonLd = useMemo(
    () => [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: settings.brand_name,
        url: settings.canonical_url,
        description: settings.seo_default_description,
        inLanguage: 'pt-BR',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Glaucia Freitas',
        url: `${settings.canonical_url.replace(/\/+$/, '')}/sobre-glaucia-freitas`,
        description: settings.institutional_description,
      },
    ],
    [settings]
  );

  usePageSeo({
    title: settings.seo_default_title,
    description: settings.seo_default_description,
    path: '/',
    canonicalBase: settings.canonical_url,
    ogType: 'website',
    ogImage: settings.default_og_image_url || HERO_IMAGE,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name || 'Reflexões';

  return (
    <div>
      {/* Seção 1 — Hero */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[82vh] flex items-center overflow-hidden bg-[#3B1543]">
        <SafeImage
          src={HERO_IMAGE}
          alt="Paisagem serena de montanhas e vegetação sob a luz suave da manhã"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#2E1135]/85 via-[#3B1543]/60 to-[#2E1135]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#2E1135]/65 via-transparent to-[#2E1135]/20"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5 sm:px-8 py-24 lg:py-32">
          <div className="max-w-2xl">
            <h1 className="font-serif text-[clamp(2.35rem,4.6vw,3.9rem)] font-medium leading-[1.12] tracking-[-0.015em] text-[#FFF9EF]">
              Cuidar de si é o começo de uma vida melhor.
            </h1>
            <p className="mt-6 font-sans text-base sm:text-lg leading-[1.7] text-[#F0E2F1] max-w-[54ch]">
              Livros e reflexões sobre bem-estar, autoconhecimento e desenvolvimento pessoal
              para inspirar escolhas mais conscientes e uma vida com mais equilíbrio.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="/livros"
                onClick={(e) => handleLink(e, '/livros')}
                className="inline-flex items-center justify-center rounded-[4px] bg-[#54205F] border border-[#FFF9EF]/25 px-7 py-3.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors whitespace-nowrap shrink-0"
              >
                Conheça os livros
              </a>
              <a
                href="/sobre-glaucia-freitas"
                onClick={(e) => handleLink(e, '/sobre-glaucia-freitas')}
                className="inline-flex items-center justify-center rounded-[4px] bg-[#78A928] px-7 py-3.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#557A19] transition-colors whitespace-nowrap shrink-0"
              >
                Sobre a autora
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 2 — Apresentação */}
      <section className="py-20 lg:py-28 bg-[#FFF9EF]">
        <div className="mx-auto max-w-[780px] px-5 sm:px-8 text-center">
          <h2 className="font-serif text-[clamp(1.85rem,3vw,2.5rem)] font-medium leading-[1.2] text-[#54205F]">
            Uma jornada de conhecimento e transformação.
          </h2>
          <BotanicalDivider className="my-7" />
          <p className="font-sans text-base sm:text-[17px] leading-[1.82] text-[#303033]">
            Os livros de Glaucia Freitas abordam diferentes dimensões da vida, convidando o
            leitor a refletir sobre seus hábitos, emoções, escolhas e propósito. Uma proposta
            de aprendizado acessível, com reflexões e ferramentas práticas para o cotidiano.
          </p>
        </div>
      </section>

      {/* Seção 3 — Destaque dos Livros */}
      <section className="py-20 lg:py-24 bg-[#FFFFFF] border-y border-[#E0CCE3]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-14">
            <div className="max-w-xl">
              <h2 className="font-serif text-[clamp(1.8rem,3vw,2.4rem)] font-medium leading-[1.2] text-[#54205F]">
                Livros para diferentes momentos da sua jornada.
              </h2>
            </div>
            <a
              href="/livros"
              onClick={(e) => handleLink(e, '/livros')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#54205F] hover:text-[#41174A] transition-colors whitespace-nowrap shrink-0"
            >
              Ver catálogo completo
              <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {books.slice(0, 3).map((book) => (
              <article key={book.id} className="group flex flex-col">
                <a
                  href={`/livros/${book.slug}`}
                  onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                  className="block max-w-[290px] w-full mx-auto md:mx-0 transition-transform duration-300 group-hover:-translate-y-1"
                >
                  <BookCover book={book} size="card" />
                </a>

                <div className="mt-7 flex flex-col flex-1">
                  <p className="font-sans text-xs text-[#557A19] font-medium tracking-[0.02em]">
                    {book.category}
                  </p>
                  <h3 className="mt-2 font-serif text-xl sm:text-[22px] font-medium leading-[1.28] text-[#54205F]">
                    <a
                      href={`/livros/${book.slug}`}
                      onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                      className="hover:text-[#41174A] transition-colors"
                    >
                      {book.title}
                    </a>
                  </h3>
                  <p className="mt-2 font-serif italic text-[15px] leading-snug text-[#5E5C63]">
                    {book.subtitle}
                  </p>
                  <p className="mt-3.5 font-sans text-sm leading-[1.7] text-[#303033] flex-1">
                    {book.short_description}
                  </p>
                  <div className="mt-6 pt-4 border-t border-[#E0CCE3]">
                    <a
                      href={`/livros/${book.slug}`}
                      onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#54205F] hover:text-[#41174A] transition-colors"
                    >
                      Conheça o livro
                      <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 4 — Sobre a Autora */}
      <section className="py-20 lg:py-28 bg-[#FFF9EF]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          {settings.author_photo_url ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-[6px] bg-[#F0E2F1] aspect-[3/4] lg:aspect-auto lg:h-full max-h-[520px] shadow-[0_12px_30px_-18px_rgba(84,32,95,0.22)]">
                  <SafeImage
                    src={settings.author_photo_url}
                    alt="Fotografia da autora Glaucia Freitas"
                    fallbackLabel="Glaucia Freitas"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <h2 className="font-serif text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.18] text-[#54205F]">
                  Conheça Glaucia Freitas
                </h2>
                <p className="mt-6 font-sans text-base sm:text-[17px] leading-[1.82] text-[#303033] max-w-[58ch]">
                  Glaucia Freitas é autora de livros dedicados ao desenvolvimento pessoal, ao
                  bem-estar e à qualidade de vida. Suas publicações abordam temas como
                  emagrecimento consciente, equilíbrio emocional, autoconhecimento e construção
                  de uma vida com mais propósito.
                </p>
                <div className="mt-9">
                  <a
                    href="/sobre-glaucia-freitas"
                    onClick={(e) => handleLink(e, '/sobre-glaucia-freitas')}
                    className="inline-flex items-center justify-center rounded-[4px] border border-[#78A928] px-6 py-3 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    Saiba mais sobre a autora
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[780px] text-center">
              <h2 className="font-serif text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.18] text-[#54205F]">
                Conheça Glaucia Freitas
              </h2>
              <BotanicalDivider className="my-7" />
              <p className="font-sans text-base sm:text-[17px] leading-[1.82] text-[#303033]">
                Glaucia Freitas é autora de livros dedicados ao desenvolvimento pessoal, ao
                bem-estar e à qualidade de vida. Suas publicações abordam temas como
                emagrecimento consciente, equilíbrio emocional, autoconhecimento e construção
                de uma vida com mais propósito.
              </p>
              <div className="mt-9">
                <a
                  href="/sobre-glaucia-freitas"
                  onClick={(e) => handleLink(e, '/sobre-glaucia-freitas')}
                  className="inline-flex items-center justify-center rounded-[4px] border border-[#78A928] px-6 py-3 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                >
                  Saiba mais sobre a autora
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Seção 5 — Categorias de Conteúdo */}
      <section className="py-20 lg:py-24 bg-[#F0E2F1] border-y border-[#E0CCE3]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="font-serif text-[clamp(1.75rem,2.8vw,2.35rem)] font-medium leading-[1.2] text-[#54205F]">
                Temas para leitura e reflexão
              </h2>
              <p className="mt-3 font-sans text-base leading-[1.7] text-[#303033]">
                Explore artigos organizados por assunto para apoiar escolhas mais conscientes
                no dia a dia.
              </p>
            </div>
            <a
              href="/categorias"
              onClick={(e) => handleLink(e, '/categorias')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#54205F] hover:text-[#41174A] transition-colors whitespace-nowrap shrink-0"
            >
              Ver todas as categorias
              <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {categories.map((cat) => (
              <a
                key={cat.id}
                href={`/categorias/${encodeURIComponent(cat.slug)}`}
                onClick={(e) =>
                  handleLink(e, `/categorias/${encodeURIComponent(cat.slug)}`)
                }
                className="group flex flex-col overflow-hidden rounded-[6px] bg-[#FFFFFF] border border-[#E0CCE3] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#78A928]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F0E2F1]">
                  <SafeImage
                    src={cat.image_url}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-serif text-lg font-medium leading-[1.3] text-[#54205F] group-hover:text-[#41174A] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-[1.65] text-[#5E5C63] flex-1">
                    {cat.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 6 — Artigos Recentes */}
      <section className="py-20 lg:py-28 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
            <div>
              <h2 className="font-serif text-[clamp(1.75rem,2.8vw,2.35rem)] font-medium leading-[1.2] text-[#54205F]">
                Artigos recentes
              </h2>
            </div>
            <a
              href="/artigos"
              onClick={(e) => handleLink(e, '/artigos')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#54205F] hover:text-[#41174A] transition-colors whitespace-nowrap shrink-0"
            >
              Todos os artigos
              <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
            </a>
          </div>

          {recentArticles.length === 0 ? (
            <p className="font-sans text-base text-[#5E5C63] py-10 border-t border-[#E0CCE3]">
              Novos artigos estão sendo preparados e serão publicados em breve.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-9 lg:gap-10">
              {recentArticles.map((article) => (
                <article key={article.id} className="group flex flex-col">
                  <a
                    href={`/artigos/${article.slug}`}
                    onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                    className="block aspect-[4/3] overflow-hidden rounded-[6px] bg-[#F0E2F1] border border-[#E0CCE3]/60"
                  >
                    <SafeImage
                      src={article.featured_image_url}
                      alt={article.title}
                      fallbackLabel={article.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </a>
                  <div className="mt-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5E5C63]">
                      <span className="text-[#557A19] font-medium">
                        {getCategoryName(article.category_id)}
                      </span>
                      {article.published_at && (
                        <>
                          <span aria-hidden="true">·</span>
                          <time dateTime={article.published_at}>
                            {formatDatePtBr(article.published_at)}
                          </time>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2.5 font-serif text-xl font-medium leading-[1.3] text-[#54205F]">
                      <a
                        href={`/artigos/${article.slug}`}
                        onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                        className="hover:text-[#41174A] transition-colors"
                      >
                        {article.title}
                      </a>
                    </h3>
                    <p className="mt-2.5 font-sans text-sm leading-[1.7] text-[#303033] flex-1">
                      {article.excerpt}
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#E0CCE3]">
                      <a
                        href={`/artigos/${article.slug}`}
                        onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#54205F] hover:text-[#41174A] transition-colors"
                      >
                        Continuar lendo
                        <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Seção 7 — Chamada Final */}
      <section className="py-20 lg:py-24 bg-[#54205F] text-[#FFF9EF] border-t-2 border-[#78A928]">
        <div className="mx-auto max-w-[760px] px-5 sm:px-8 text-center">
          <h2 className="font-serif text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.18] text-[#FFF9EF]">
            Encontre inspiração para sua próxima leitura.
          </h2>
          <p className="mt-5 font-sans text-base sm:text-[17px] leading-[1.78] text-[#F0E2F1] max-w-[54ch] mx-auto">
            Explore os livros e descubra novas perspectivas para cuidar de si e construir uma
            vida mais equilibrada.
          </p>
          <div className="mt-9">
            <a
              href="/livros"
              onClick={(e) => handleLink(e, '/livros')}
              className="inline-flex items-center justify-center rounded-[4px] bg-[#78A928] px-8 py-3.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#557A19] transition-colors whitespace-nowrap shrink-0"
            >
              Explorar todos os livros
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
