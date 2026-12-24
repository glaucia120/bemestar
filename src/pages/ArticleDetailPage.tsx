import { ArrowLeft, ArrowRight, Check, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sanitizeEditorialHtml } from '../../shared/sanitize.ts';
import type { Article, Category, SiteSettings } from '../../shared/types.ts';
import { estimateReadingMinutes, formatDatePtBr } from '../../shared/types.ts';
import { BotanicalDivider } from '../components/BotanicalDivider.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface ArticleDetailPageProps {
  slug: string;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function ArticleDetailPage({ slug, settings, onNavigate }: ArticleDetailPageProps) {
  const [article, setArticle] = useState<Article | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    api
      .getArticle(slug)
      .then((res) => {
        if (!active) return;
        setArticle(res.article);
        setCategory(res.category);
        setRelated(res.related);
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

  const safeHtml = useMemo(
    () => (article ? sanitizeEditorialHtml(article.content) : ''),
    [article]
  );

  const jsonLd = useMemo(() => {
    if (!article) return undefined;
    const base = settings.canonical_url.replace(/\/+$/, '');
    const imgUrl = article.featured_image_url
      ? article.featured_image_url.startsWith('http')
        ? article.featured_image_url
        : `${base}${article.featured_image_url}`
      : undefined;

    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.seo_description || article.excerpt,
        image: imgUrl,
        datePublished: article.published_at || article.created_at,
        dateModified: article.updated_at,
        inLanguage: 'pt-BR',
        author: {
          '@type': 'Person',
          name: article.author_name || 'Glaucia Freitas',
          url: `${base}/sobre-glaucia-freitas`,
        },
        publisher: {
          '@type': 'Person',
          name: 'Glaucia Freitas',
        },
        mainEntityOfPage: `${base}/artigos/${article.slug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
          { '@type': 'ListItem', position: 2, name: 'Artigos', item: `${base}/artigos` },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: `${base}/artigos/${article.slug}`,
          },
        ],
      },
    ];
  }, [article, settings.canonical_url]);

  usePageSeo({
    title: article?.seo_title || (article ? `${article.title} | Glaucia Freitas` : 'Artigo | Glaucia Freitas'),
    description: article?.seo_description || article?.excerpt || settings.seo_default_description,
    path: `/artigos/${slug}`,
    canonicalBase: settings.canonical_url,
    ogType: 'article',
    ogImage: article?.featured_image_url,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[780px] px-5 sm:px-8 py-24 text-center text-sm text-[#5E5C63]">
        Carregando artigo...
      </div>
    );
  }

  if (notFound || !article) {
    return (
      <div className="mx-auto max-w-[700px] px-5 sm:px-8 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#54205F]">
          Artigo não encontrado
        </h1>
        <p className="mt-4 text-base text-[#303033]">
          Este conteúdo não está disponível ou ainda não foi publicado.
        </p>
        <a
          href="/artigos"
          onClick={(e) => handleLink(e, '/artigos')}
          className="mt-8 inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors"
        >
          Ver todos os artigos
        </a>
      </div>
    );
  }

  return (
    <article className="bg-[#FFFFFF]">
      <header className="bg-[#FFF9EF] pt-12 pb-14 lg:pt-16 lg:pb-18 border-b border-[#E0CCE3]">
        <div className="mx-auto max-w-[820px] px-5 sm:px-8">
          <nav aria-label="Caminho de navegação" className="text-xs text-[#5E5C63] mb-8">
            <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#54205F]">
              Início
            </a>
            <span className="mx-2 text-[#78A928]" aria-hidden="true">
              /
            </span>
            <a
              href="/artigos"
              onClick={(e) => handleLink(e, '/artigos')}
              className="hover:text-[#54205F]"
            >
              Artigos
            </a>
            <span className="mx-2 text-[#78A928]" aria-hidden="true">
              /
            </span>
            <span className="text-[#54205F] font-medium line-clamp-1 inline">{article.title}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5E5C63]">
            {category && (
              <a
                href={`/categorias/${encodeURIComponent(category.slug)}`}
                onClick={(e) =>
                  handleLink(e, `/categorias/${encodeURIComponent(category.slug)}`)
                }
                className="text-[#557A19] font-medium hover:underline"
              >
                {category.name}
              </a>
            )}
            {article.published_at && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={article.published_at}>
                  {formatDatePtBr(article.published_at)}
                </time>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{estimateReadingMinutes(article.content)} min de leitura</span>
          </div>

          <h1 className="mt-4 font-serif text-[clamp(2rem,4vw,3.1rem)] font-medium leading-[1.15] text-[#54205F]">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="mt-4 font-serif italic text-xl leading-[1.5] text-[#5E5C63]">
              {article.subtitle}
            </p>
          )}

          <div className="mt-7 pt-5 border-t border-[#E0CCE3] flex flex-wrap items-center justify-between gap-4 text-sm text-[#303033]">
            <span>Por {article.author_name || 'Glaucia Freitas'}</span>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#54205F] hover:text-[#41174A] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#78A928]" aria-hidden="true" />
                  Link copiado
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#78A928]" aria-hidden="true" />
                  Copiar link
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {article.featured_image_url && (
        <div className="mx-auto max-w-[920px] px-5 sm:px-8 pt-12">
          <div className="overflow-hidden rounded-[6px] bg-[#F0E2F1] aspect-[16/10] border border-[#E0CCE3]/60">
            <SafeImage
              src={article.featured_image_url}
              alt={article.title}
              fallbackLabel={article.title}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Main prose column constrained to ~68ch reading measure */}
      <div className="mx-auto max-w-[700px] px-5 sm:px-8 py-12 lg:py-16">
        <div
          className="editorial-prose"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />

        {article.keywords.length > 0 && (
          <p className="mt-12 pt-6 border-t border-[#E0CCE3] text-xs text-[#5E5C63]">
            <span className="font-medium text-[#54205F]">Temas abordados:</span>{' '}
            {article.keywords.join(' · ')}
          </p>
        )}

        <div className="mt-12 p-8 bg-[#F0E2F1] rounded-[6px] border border-[#E0CCE3] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#54205F]">
              Aprofunde esta reflexão
            </h2>
            <p className="mt-1.5 text-sm text-[#303033]">
              Conheça os livros publicados por Glaucia Freitas sobre bem-estar e equilíbrio.
            </p>
          </div>
          <a
            href="/livros"
            onClick={(e) => handleLink(e, '/livros')}
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] transition-colors whitespace-nowrap shrink-0"
          >
            Conheça os livros
            <ArrowRight className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-10">
          <a
            href="/artigos"
            onClick={(e) => handleLink(e, '/artigos')}
            className="inline-flex items-center gap-2 text-sm text-[#303033] hover:text-[#54205F] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#78A928]" aria-hidden="true" />
            Voltar para todos os artigos
          </a>
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-[#FFF9EF] py-16 border-t border-[#E0CCE3]">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <BotanicalDivider className="mb-10" />
            <h2 className="font-serif text-2xl font-medium text-[#54205F] mb-10 text-center">
              Outras leituras recomendadas
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-9">
              {related.map((item) => (
                <article key={item.id} className="group">
                  <a
                    href={`/artigos/${item.slug}`}
                    onClick={(e) => handleLink(e, `/artigos/${item.slug}`)}
                    className="block aspect-[4/3] overflow-hidden rounded-[6px] bg-[#F0E2F1] border border-[#E0CCE3]/60"
                  >
                    <SafeImage
                      src={item.featured_image_url}
                      alt={item.title}
                      fallbackLabel={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </a>
                  <h3 className="mt-4 font-serif text-lg font-medium leading-[1.3] text-[#54205F]">
                    <a
                      href={`/artigos/${item.slug}`}
                      onClick={(e) => handleLink(e, `/artigos/${item.slug}`)}
                      className="hover:text-[#41174A] transition-colors"
                    >
                      {item.title}
                    </a>
                  </h3>
                  <p className="mt-2 text-sm text-[#303033] line-clamp-2">{item.excerpt}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
