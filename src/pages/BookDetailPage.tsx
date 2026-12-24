import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Book, SiteSettings } from '../../shared/types.ts';
import { isSafeExternalUrl } from '../../shared/types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface BookDetailPageProps {
  slug: string;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function BookDetailPage({ slug, settings, onNavigate }: BookDetailPageProps) {
  const [book, setBook] = useState<Book | null>(null);
  const [otherBooks, setOtherBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    api
      .getBook(slug)
      .then((res) => {
        if (!active) return;
        setBook(res.book);
        setOtherBooks(res.otherBooks);
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => {
    if (!book) return undefined;
    const base = settings.canonical_url.replace(/\/+$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: book.title,
        alternateName: book.subtitle,
        description: book.commercial_description,
        genre: book.category,
        inLanguage: 'pt-BR',
        url: `${base}/livros/${book.slug}`,
        author: {
          '@type': 'Person',
          name: 'Glaucia Freitas',
          url: `${base}/sobre-glaucia-freitas`,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
          { '@type': 'ListItem', position: 2, name: 'Livros', item: `${base}/livros` },
          { '@type': 'ListItem', position: 3, name: book.title, item: `${base}/livros/${book.slug}` },
        ],
      },
    ];
  }, [book, settings.canonical_url]);

  usePageSeo({
    title: book ? `${book.title} | Glaucia Freitas` : 'Livro | Glaucia Freitas',
    description: book
      ? book.short_description || book.commercial_description.slice(0, 155)
      : settings.seo_default_description,
    path: `/livros/${slug}`,
    canonicalBase: settings.canonical_url,
    ogType: 'book',
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-24 text-center text-sm text-[#5E5C63]">
        Carregando informações do livro...
      </div>
    );
  }

  if (notFound || !book) {
    return (
      <div className="mx-auto max-w-[700px] px-5 sm:px-8 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#54205F]">
          Livro não encontrado
        </h1>
        <p className="mt-4 text-base text-[#303033]">
          A publicação que você procura não está disponível no momento.
        </p>
        <a
          href="/livros"
          onClick={(e) => handleLink(e, '/livros')}
          className="mt-8 inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
        >
          Voltar para o catálogo
        </a>
      </div>
    );
  }

  const hasAmazon = isSafeExternalUrl(book.amazon_url);
  const hasGooglePlay = isSafeExternalUrl(book.google_play_url);

  return (
    <div className="bg-[#FFF9EF]">
      {/* Breadcrumb + Book Hero */}
      <section className="py-12 lg:py-20 bg-[#FFFFFF] border-b border-[#E0CCE3]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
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
            <a
              href="/livros"
              onClick={(e) => handleLink(e, '/livros')}
              className="hover:text-[#54205F] transition-colors"
            >
              Livros
            </a>
            <span className="mx-2 text-[#78A928]" aria-hidden="true">
              /
            </span>
            <span className="text-[#54205F] font-medium">{book.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <div className="max-w-[360px] mx-auto lg:mx-0">
                <BookCover book={book} size="detail" />
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-sans text-xs text-[#557A19] font-medium tracking-[0.04em]">
                {book.category}
              </p>
              <h1 className="mt-3 font-serif text-[clamp(2rem,3.8vw,3.1rem)] font-medium leading-[1.14] text-[#54205F]">
                {book.title}
              </h1>
              <p className="mt-3 font-serif italic text-xl leading-[1.45] text-[#5E5C63]">
                {book.subtitle}
              </p>
              <p className="mt-2 font-sans text-sm text-[#5E5C63]">
                Por Glaucia Freitas
              </p>

              <p className="mt-7 font-sans text-base sm:text-[17px] leading-[1.82] text-[#303033] max-w-[60ch]">
                {book.commercial_description}
              </p>

              {/* Purchase buttons — strictly hidden when URL is empty */}
              {(hasAmazon || hasGooglePlay) && (
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  {hasAmazon && (
                    <a
                      href={book.amazon_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-6 py-3.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
                    >
                      Comprar na Amazon
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {hasGooglePlay && (
                    <a
                      href={book.google_play_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-[4px] border border-[#78A928] px-6 py-3.5 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors"
                    >
                      Comprar no Google Play Livros
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-[#E0CCE3]">
                <a
                  href="/livros"
                  onClick={(e) => handleLink(e, '/livros')}
                  className="inline-flex items-center gap-2 text-sm text-[#303033] hover:text-[#54205F] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                  Voltar ao catálogo de livros
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content Presentation + Themes + Audience + Benefits */}
      <section className="py-16 lg:py-24 bg-[#FFF9EF]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-7 space-y-12">
            <div>
              <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-[#54205F]">
                Sobre o conteúdo
              </h2>
              <p className="mt-4 font-sans text-base leading-[1.85] text-[#303033]">
                {book.content_presentation}
              </p>
            </div>

            {book.reading_benefits.length > 0 && (
              <div className="pt-8 border-t border-[#E0CCE3]">
                <h2 className="font-serif text-2xl font-medium text-[#54205F]">
                  O que a leitura pode proporcionar
                </h2>
                <ul className="mt-5 space-y-3.5 font-sans text-base leading-[1.7] text-[#303033]">
                  {book.reading_benefits.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-2.5 h-1.5 w-1.5 rounded-full bg-[#78A928] shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 space-y-10">
            {book.themes.length > 0 && (
              <div className="bg-[#FFFFFF] border border-[#E0CCE3] rounded-[6px] p-7">
                <h2 className="font-serif text-xl font-medium text-[#54205F]">
                  Principais temas
                </h2>
                <ul className="mt-4 divide-y divide-[#F0E2F1] text-sm text-[#303033]">
                  {book.themes.map((theme, idx) => (
                    <li key={idx} className="py-2.5">
                      {theme}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {book.target_audience.length > 0 && (
              <div className="bg-[#F0E2F1] border border-[#E0CCE3] rounded-[6px] p-7">
                <h2 className="font-serif text-xl font-medium text-[#54205F]">
                  Para quem este livro pode ser interessante
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-[1.7] text-[#303033]">
                  {book.target_audience.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Other Books */}
      {otherBooks.length > 0 && (
        <section className="py-16 lg:py-24 bg-[#FFFFFF] border-t border-[#E0CCE3]">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <BotanicalDivider className="mb-12" />
            <h2 className="font-serif text-2xl sm:text-[30px] font-medium text-[#54205F] mb-10 text-center">
              Outros livros da autora
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-4xl mx-auto">
              {otherBooks.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col sm:flex-row gap-6 items-start sm:items-center"
                >
                  <a
                    href={`/livros/${item.slug}`}
                    onClick={(e) => handleLink(e, `/livros/${item.slug}`)}
                    className="w-32 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5"
                  >
                    <BookCover book={item} size="small" />
                  </a>
                  <div>
                    <p className="text-xs text-[#557A19] font-medium">{item.category}</p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-[#54205F]">
                      <a
                        href={`/livros/${item.slug}`}
                        onClick={(e) => handleLink(e, `/livros/${item.slug}`)}
                        className="hover:text-[#41174A] transition-colors"
                      >
                        {item.title}
                      </a>
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#303033]">
                      {item.subtitle}
                    </p>
                    <a
                      href={`/livros/${item.slug}`}
                      onClick={(e) => handleLink(e, `/livros/${item.slug}`)}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#54205F] hover:text-[#41174A]"
                    >
                      Conheça o livro
                      <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
