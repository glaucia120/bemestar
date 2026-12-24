import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Article, Category, SiteSettings } from '../../shared/types.ts';
import { estimateReadingMinutes, formatDatePtBr } from '../../shared/types.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface ArticlesPageProps {
  settings: SiteSettings;
  initialCategorySlug: string;
  onNavigate: (path: string) => void;
}

export function ArticlesPage({
  settings,
  initialCategorySlug,
  onNavigate,
}: ArticlesPageProps) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState(initialCategorySlug);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveCategory(initialCategorySlug);
  }, [initialCategorySlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getArticles({ categoria: activeCategory || undefined, busca: query || undefined })
      .then((res) => {
        if (!active) return;
        setArticles(res.articles);
        setCategories(res.categories);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategory, query]);

  const jsonLd = useMemo(() => {
    const base = settings.canonical_url.replace(/\/+$/, '');
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
        { '@type': 'ListItem', position: 2, name: 'Artigos', item: `${base}/artigos` },
      ],
    };
  }, [settings.canonical_url]);

  usePageSeo({
    title: 'Artigos e Reflexões | Glaucia Freitas',
    description:
      'Leituras sobre emagrecimento consciente, saúde emocional, bem-estar integrativo e desenvolvimento pessoal.',
    path: '/artigos',
    canonicalBase: settings.canonical_url,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const selectCategory = (slug: string) => {
    setActiveCategory(slug);
    const nextUrl = slug ? `/artigos?categoria=${encodeURIComponent(slug)}` : '/artigos';
    window.history.replaceState({}, '', nextUrl);
  };

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name || 'Reflexões';

  return (
    <div className="bg-[#FFF9EF] min-h-[70vh]">
      <section className="py-16 lg:py-20 bg-[#F0E2F1] border-b border-[#E0CCE3]">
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
            <span className="text-[#54205F] font-medium">Artigos</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <h1 className="font-serif text-[clamp(2.1rem,4vw,3.1rem)] font-medium leading-[1.15] text-[#54205F]">
                Artigos e reflexões
              </h1>
              <p className="mt-4 font-sans text-base sm:text-lg leading-[1.75] text-[#303033]">
                Conteúdos informativos sobre hábitos saudáveis, equilíbrio emocional,
                bem-estar e autoconhecimento.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(searchInput.trim());
              }}
              className="w-full lg:w-80 flex items-center border border-[#E0CCE3] bg-[#FFFFFF] rounded-[4px] overflow-hidden focus-within:border-[#54205F]"
            >
              <label htmlFor="busca-artigos" className="sr-only">
                Pesquisar artigos
              </label>
              <input
                id="busca-artigos"
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value.trim()) setQuery('');
                }}
                placeholder="Buscar artigos..."
                className="flex-1 bg-transparent px-4 py-2.5 text-sm text-[#303033] placeholder:text-[#5E5C63] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Pesquisar"
                className="px-3.5 py-2.5 text-[#54205F] hover:bg-[#F0E2F1] transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Interactive category filter controls */}
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectCategory('')}
              className={`px-4 py-2 text-sm rounded-[4px] transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === ''
                  ? 'bg-[#54205F] text-[#FFFFFF] font-medium'
                  : 'bg-[#FFFFFF] text-[#303033] hover:border-[#78A928] border border-[#E0CCE3]'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectCategory(cat.slug)}
                className={`px-4 py-2 text-sm rounded-[4px] transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat.slug
                    ? 'bg-[#54205F] text-[#FFFFFF] font-medium'
                    : 'bg-[#FFFFFF] text-[#303033] hover:border-[#78A928] border border-[#E0CCE3]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-[#FFF9EF]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          {loading ? (
            <p className="text-sm text-[#5E5C63] py-12 text-center">Carregando artigos...</p>
          ) : articles.length === 0 ? (
            <div className="py-16 text-center max-w-md mx-auto">
              <p className="font-serif text-xl text-[#54205F]">
                Nenhum artigo encontrado.
              </p>
              <p className="mt-2 text-sm text-[#5E5C63]">
                Tente limpar a busca ou selecionar outra categoria.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setQuery('');
                  selectCategory('');
                }}
                className="mt-6 rounded-[4px] border border-[#78A928] px-5 py-2.5 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors"
              >
                Ver todos os artigos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {articles.map((article) => (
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
                      <span aria-hidden="true">·</span>
                      <span>{estimateReadingMinutes(article.content)} min</span>
                    </div>

                    <h2 className="mt-2.5 font-serif text-xl sm:text-[22px] font-medium leading-[1.3] text-[#54205F]">
                      <a
                        href={`/artigos/${article.slug}`}
                        onClick={(e) => handleLink(e, `/artigos/${article.slug}`)}
                        className="hover:text-[#41174A] transition-colors"
                      >
                        {article.title}
                      </a>
                    </h2>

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
    </div>
  );
}
