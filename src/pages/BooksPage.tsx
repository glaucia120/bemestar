import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import type { Book, SiteSettings } from '../../shared/types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { usePageSeo } from '../lib/seo.ts';

interface BooksPageProps {
  settings: SiteSettings;
  books: Book[];
  onNavigate: (path: string) => void;
}

export function BooksPage({ settings, books, onNavigate }: BooksPageProps) {
  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Início',
          item: `${settings.canonical_url.replace(/\/+$/, '')}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Livros',
          item: `${settings.canonical_url.replace(/\/+$/, '')}/livros`,
        },
      ],
    }),
    [settings.canonical_url]
  );

  usePageSeo({
    title: 'Livros de Glaucia Freitas | Catálogo Editorial',
    description:
      'Conhecimento, reflexão e ferramentas práticas para diferentes jornadas de desenvolvimento pessoal, saúde emocional e bem-estar integral.',
    path: '/livros',
    canonicalBase: settings.canonical_url,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="bg-[#FFF9EF]">
      <section className="py-16 lg:py-24 bg-[#F0E2F1] border-b border-[#E0CCE3]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <nav aria-label="Caminho de navegação" className="text-xs text-[#5E5C63] mb-6">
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
            <span className="text-[#54205F] font-medium">Livros</span>
          </nav>

          <div className="max-w-2xl">
            <h1 className="font-serif text-[clamp(2.1rem,4vw,3.2rem)] font-medium leading-[1.15] text-[#54205F]">
              Livros de Glaucia Freitas
            </h1>
            <p className="mt-5 font-sans text-base sm:text-lg leading-[1.75] text-[#303033]">
              Conhecimento, reflexão e ferramentas práticas para diferentes jornadas de
              desenvolvimento pessoal.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 space-y-20">
          {books.map((book, idx) => (
            <article
              key={book.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-center pb-20 border-b border-[#E0CCE3] last:border-b-0 last:pb-0"
            >
              <div
                className={`md:col-span-4 ${
                  idx % 2 === 1 ? 'md:order-2' : 'md:order-1'
                }`}
              >
                <a
                  href={`/livros/${book.slug}`}
                  onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                  className="block max-w-[300px] mx-auto transition-transform duration-300 hover:-translate-y-1"
                >
                  <BookCover book={book} size="card" />
                </a>
              </div>

              <div
                className={`md:col-span-8 ${
                  idx % 2 === 1 ? 'md:order-1' : 'md:order-2'
                }`}
              >
                <p className="font-sans text-xs text-[#557A19] font-medium tracking-[0.03em]">
                  {book.category}
                </p>
                <h2 className="mt-2 font-serif text-[clamp(1.75rem,3vw,2.4rem)] font-medium leading-[1.2] text-[#54205F]">
                  <a
                    href={`/livros/${book.slug}`}
                    onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                    className="hover:text-[#41174A] transition-colors"
                  >
                    {book.title}
                  </a>
                </h2>
                <p className="mt-2 font-serif italic text-lg text-[#5E5C63]">
                  {book.subtitle}
                </p>
                <p className="mt-5 font-sans text-base leading-[1.8] text-[#303033] max-w-[60ch]">
                  {book.commercial_description}
                </p>

                {book.themes.length > 0 && (
                  <p className="mt-5 font-sans text-sm text-[#5E5C63]">
                    <span className="font-medium text-[#54205F]">Temas principais:</span>{' '}
                    {book.themes.join(' · ')}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href={`/livros/${book.slug}`}
                    onClick={(e) => handleLink(e, `/livros/${book.slug}`)}
                    className="inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
                  >
                    Conheça o livro
                    <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>

        <BotanicalDivider className="mt-20" />
      </section>
    </div>
  );
}
