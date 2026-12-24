import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Article, Category, SiteSettings } from '../../shared/types.ts';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface CategoriesPageProps {
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  onNavigate: (path: string) => void;
}

export function CategoriesPage({
  settings,
  categories,
  articles: initialArticles,
  onNavigate,
}: CategoriesPageProps) {
  const [articles, setArticles] = useState<Article[]>(initialArticles);

  useEffect(() => {
    let active = true;
    api
      .getArticles()
      .then((res) => {
        if (active) setArticles(res.articles);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const jsonLd = useMemo(() => {
    const base = settings.canonical_url.replace(/\/+$/, '');
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Categorias de conteúdo',
        url: `${base}/categorias`,
        inLanguage: 'pt-BR',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
          { '@type': 'ListItem', position: 2, name: 'Categorias', item: `${base}/categorias` },
        ],
      },
    ];
  }, [settings.canonical_url]);

  usePageSeo({
    title: 'Categorias | Glaucia Freitas',
    description:
      'Explore todas as categorias de conteúdo sobre emagrecimento consciente, saúde emocional, bem-estar integral e autoconhecimento.',
    path: '/categorias',
    canonicalBase: settings.canonical_url,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const countArticles = (categoryId: string) =>
    articles.filter((a) => a.category_id === categoryId).length;

  return (
    <div className="bg-[#F5F1E8] min-h-[70vh]">
      <section className="py-16 lg:py-24 border-b border-[#D8C6A5]/60">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <nav aria-label="Caminho de navegação" className="text-xs text-[#68716B] mb-6">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="hover:text-[#234C38] transition-colors"
            >
              Início
            </a>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-[#1F2D26]">Categorias</span>
          </nav>

          <div className="max-w-2xl">
            <h1 className="font-serif text-[clamp(2.1rem,4vw,3.15rem)] font-medium leading-[1.15] text-[#1F2D26]">
              Categorias de conteúdo
            </h1>
            <p className="mt-4 font-sans text-base sm:text-lg leading-[1.75] text-[#4A5850]">
              Navegue pelos temas abordados nos artigos e livros de Glaucia Freitas para
              encontrar leituras alinhadas ao momento que você vive.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {categories.map((cat) => {
              const total = countArticles(cat.id);
              return (
                <article
                  key={cat.id}
                  className="group overflow-hidden rounded-[6px] bg-white border border-[#D8C6A5]/65 flex flex-col"
                >
                  <a
                    href={`/categorias/${cat.slug}`}
                    onClick={(e) => handleLink(e, `/categorias/${cat.slug}`)}
                    className="block aspect-[16/10] overflow-hidden bg-[#EBE4D6]"
                  >
                    <SafeImage
                      src={cat.image_url}
                      alt={cat.name}
                      fallbackLabel={cat.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </a>

                  <div className="p-7 flex flex-col flex-1">
                    <p className="text-xs text-[#68716B] tabular-nums">
                      {total === 1 ? '1 artigo publicado' : `${total} artigos publicados`}
                    </p>
                    <h2 className="mt-2 font-serif text-2xl font-medium leading-[1.25] text-[#1F2D26]">
                      <a
                        href={`/categorias/${cat.slug}`}
                        onClick={(e) => handleLink(e, `/categorias/${cat.slug}`)}
                        className="hover:text-[#234C38] transition-colors"
                      >
                        {cat.name}
                      </a>
                    </h2>
                    <p className="mt-3 font-sans text-sm sm:text-[15px] leading-[1.75] text-[#55615B] flex-1">
                      {cat.description}
                    </p>
                    <div className="mt-6 pt-4 border-t border-[#EBE4D6]">
                      <a
                        href={`/categorias/${cat.slug}`}
                        onClick={(e) => handleLink(e, `/categorias/${cat.slug}`)}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#234C38] hover:text-[#1A3A2A] transition-colors"
                      >
                        Explorar categoria
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <BotanicalDivider className="mt-20" />
        </div>
      </section>
    </div>
  );
}
