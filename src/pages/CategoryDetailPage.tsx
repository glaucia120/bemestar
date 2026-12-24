import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Article, Book, Category, SiteSettings } from '../../shared/types.ts';
import { estimateReadingMinutes, formatDatePtBr } from '../../shared/types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface CategoryDetailPageProps {
  slug: string;
  settings: SiteSettings;
  categories: Category[];
  books: Book[];
  onNavigate: (path: string) => void;
}

export function CategoryDetailPage({
  slug,
  settings,
  categories,
  books,
  onNavigate,
}: CategoryDetailPageProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>(categories);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAllCategories(categories);
  }, [categories]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getArticles({ categoria: slug })
      .then((res) => {
        if (!active) return;
        setArticles(res.articles);
        setAllCategories(res.categories);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const category = useMemo(
    () => allCategories.find((c) => c.slug === slug) || null,
    [allCategories, slug]
  );

  const otherCategories = useMemo(
    () => allCategories.filter((c) => c.slug !== slug),
    [allCategories, slug]
  );

  const jsonLd = useMemo(() => {
    if (!category) return undefined;
    const base = settings.canonical_url.replace(/\/+$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: category.name,
        description: category.description,
        url: `${base}/categorias/${category.slug}`,
        inLanguage: 'pt-BR',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
          { '@type': 'ListItem', position: 2, name: 'Categorias', item: `${base}/categorias` },
          {
            '@type': 'ListItem',
            position: 3,
            name: category.name,
            item: `${base}/categorias/${category.slug}`,
          },
        ],
      },
    ];
  }, [category, settings.canonical_url]);

  usePageSeo({
    title: category
      ? `${category.name} | Categorias | Glaucia Freitas`
      : 'Categoria | Glaucia Freitas',
    description: category?.description || settings.seo_default_description,
    path: `/categorias/${slug}`,
    canonicalBase: settings.canonical_url,
    ogImage: category?.image_url,
    noindex: !loading && !category,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (!loading && !category) {
    return (
      <div className="mx-auto max-w-[700px] px-5 sm:px-8 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#1F2D26]">
          Categoria não encontrada
        </h1>
        <p className="mt-4 text-base text-[#55615B]">
          A categoria solicitada não está disponível.
        </p>
        <a
          href="/categorias"
          onClick={(e) => handleLink(e, '/categorias')}
          className="mt-8 inline-flex items-center gap-2 rounded-[4px] bg-[#234C38] px-6 py-3 text-sm font-medium text-[#F5F1E8] hover:bg-[#1A3A2A] transition-colors"
        >
          Ver todas as categorias
        </a>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F1E8] min-h-[70vh]">
      <section className="bg-white border-b border-[#D8C6A5]/60 py-14 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <nav aria-label="Caminho de navegação" className="text-xs text-[#68716B] mb-8">
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#234C38]">
              Início
            </a>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <a
              href="/categorias"
              onClick={(e) => handleLink(e, '/categorias')}
              className="hover:text-[#234C38]"
            >
              Categorias
            </a>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-[#1F2D26]">{category?.name || '...'}</span>
          </nav>

          {category && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7">
                <p className="text-xs text-[#68716B] tracking-[0.03em]">Categoria</p>
                <h1 className="mt-2 font-serif text-[clamp(2rem,3.8vw,3.1rem)] font-medium leading-[1.15] text-[#1F2D26]">
                  {category.name}
                </h1>
                <p className="mt-5 font-sans text-base sm:text-lg leading-[1.78] text-[#4A5850] max-w-[58ch]">
                  {category.description}
                </p>
                <div className="mt-7">
                  <a
                    href="/categorias"
                    onClick={(e) => handleLink(e, '/categorias')}
                    className="inline-flex items-center gap-2 text-sm text-[#55615B] hover:text-[#234C38] transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    Todas as categorias
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="aspect-[4/3] overflow-hidden rounded-[6px] bg-[#EBE4D6]">
                  <SafeImage
                    src={category.image_url}
                    alt={category.name}
                    fallbackLabel={category.name}
                    loading="eager"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-[#1F2D26] mb-10">
            Artigos nesta categoria
          </h2>

          {loading ? (
            <p className="text-sm text-[#68716B] py-10">Carregando artigos...</p>
          ) : articles.length === 0 ? (
            <div className="bg-white border border-[#D8C6A5]/65 rounded-[6px] p-10 text-center max-w-xl">
              <p className="font-serif text-xl text-[#1F2D26]">
                Novos artigos estão a caminho.
              </p>
              <p className="mt-2 text-sm text-[#55615B]">
                Ainda não há publicações nesta categoria. Enquanto isso, explore os livros ou
                outros temas do blog.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a
                  href="/artigos"
                  onClick={(e) => handleLink(e, '/artigos')}
                  className="rounded-[4px] bg-[#234C38] px-5 py-2.5 text-sm font-medium text-[#F5F1E8] hover:bg-[#1A3A2A]"
                >
                  Ver todos os artigos
                </a>
                <a
                  href="/livros"
                  onClick={(e) => handleLink(e, '/livros')}
                  className="rounded-[4px] border border-[#234C38] px-5 py-2.5 text-sm font-medium text-[#234C38] hover:bg-[#234C38] hover:text-[#F5F1E8]"
                >
                  Conheça os livros
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {articles.map((article) => (
                <article key={article.id} className="group flex flex-col">
                  <a
                    href={`/artigos/${article.slug}`}
                    onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                    className="block aspect-[4/3] overflow-hidden rounded-[6px] bg-[#EBE4D6]"
                  >
                    <SafeImage
                      src={article.featured_image_url}
                      alt={article.title}
                      fallbackLabel={article.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </a>
                  <div className="mt-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#68716B]">
                      {article.published_at && (
                        <>
                          <time dateTime={article.published_at}>
                            {formatDatePtBr(article.published_at)}
                          </time>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{estimateReadingMinutes(article.content)} min</span>
                    </div>
                    <h3 className="mt-2 font-serif text-xl font-medium leading-[1.3] text-[#1F2D26]">
                      <a
                        href={`/artigos/${article.slug}`}
                        onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                        className="hover:text-[#234C38] transition-colors"
                      >
                        {article.title}
                      </a>
                    </h3>
                    <p className="mt-2.5 text-sm leading-[1.7] text-[#55615B] flex-1">
                      {article.excerpt}
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#D8C6A5]/60">
                      <a
                        href={`/artigos/${article.slug}`}
                        onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#234C38] hover:text-[#1A3A2A]"
                      >
                        Continuar lendo
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Other categories */}
          {otherCategories.length > 0 && (
            <div className="mt-20 pt-14 border-t border-[#D8C6A5]/65">
              <h2 className="font-serif text-2xl font-medium text-[#1F2D26] mb-8">
                Outras categorias
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {otherCategories.map((c) => (
                  <a
                    key={c.id}
                    href={`/categorias/${c.slug}`}
                    onClick={(e) => handleLink(e, `/categorias/${c.slug}`)}
                    className="group bg-white border border-[#D8C6A5]/60 rounded-[6px] p-5 hover:border-[#234C38] transition-colors"
                  >
                    <h3 className="font-serif text-lg font-medium text-[#1F2D26] group-hover:text-[#234C38]">
                      {c.name}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#5D6862]">
                      {c.description}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Books CTA */}
      {books.length > 0 && (
        <section className="py-16 bg-white border-t border-[#D8C6A5]/60">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <BotanicalDivider className="mb-10" />
            <h2 className="font-serif text-2xl font-medium text-[#1F2D26] text-center mb-10">
              Livros de Glaucia Freitas
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {books.slice(0, 3).map((b) => (
                <a
                  key={b.id}
                  href={`/livros/${b.slug}`}
                  onClick={(e) => handleLink(e, `/livros/${b.slug}`)}
                  className="group flex flex-col items-center text-center"
                >
                  <div className="w-36 transition-transform duration-300 group-hover:-translate-y-1">
                    <BookCover book={b} size="small" />
                  </div>
                  <h3 className="mt-4 font-serif text-base font-medium text-[#1F2D26] group-hover:text-[#234C38]">
                    {b.title}
                  </h3>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
