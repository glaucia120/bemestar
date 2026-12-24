import type { DataStore } from './store.ts';
import { isArticlePubliclyVisible } from './store.ts';

export interface RouteSeoMeta {
  status: number;
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: string;
  ogImage: string;
  robots: string;
  jsonLd: Array<Record<string, unknown>>;
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function absUrl(base: string, maybeRelative: string): string {
  if (!maybeRelative) return '';
  if (maybeRelative.startsWith('http://') || maybeRelative.startsWith('https://')) {
    return maybeRelative;
  }
  return `${base}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
}

export function resolveRouteSeo(rawPathname: string, store: DataStore): RouteSeoMeta {
  const base = (store.settings.canonical_url || 'https://glauciafreitas.vercel.app').replace(
    /\/+$/,
    ''
  );
  const pathname = (rawPathname || '/').replace(/\/+$/, '') || '/';
  const defaultOg = absUrl(base, store.settings.default_og_image_url);
  const now = Date.now();

  if (pathname === '/') {
    return {
      status: 200,
      title: store.settings.seo_default_title,
      description: store.settings.seo_default_description,
      canonicalUrl: `${base}/`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: store.settings.brand_name,
          url: `${base}/`,
          description: store.settings.seo_default_description,
          inLanguage: 'pt-BR',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Glaucia Freitas',
          url: `${base}/sobre-glaucia-freitas`,
          description: store.settings.institutional_description,
        },
      ],
    };
  }

  if (pathname === '/livros') {
    return {
      status: 200,
      title: 'Livros de Glaucia Freitas | Catálogo Editorial',
      description:
        'Conhecimento, reflexão e ferramentas práticas para diferentes jornadas de desenvolvimento pessoal, saúde emocional e bem-estar integral.',
      canonicalUrl: `${base}/livros`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Início', item: `${base}/` },
            { '@type': 'ListItem', position: 2, name: 'Livros', item: `${base}/livros` },
          ],
        },
      ],
    };
  }

  if (pathname.startsWith('/livros/')) {
    const slug = decodeURIComponent(pathname.slice('/livros/'.length));
    const book = store.books.find((b) => b.slug === slug && b.status === 'published');
    if (book) {
      return {
        status: 200,
        title: `${book.title} | Glaucia Freitas`,
        description: book.short_description || book.commercial_description.slice(0, 155),
        canonicalUrl: `${base}/livros/${book.slug}`,
        ogType: 'book',
        ogImage: absUrl(base, book.cover_url) || defaultOg,
        robots: 'index, follow',
        jsonLd: [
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
              {
                '@type': 'ListItem',
                position: 3,
                name: book.title,
                item: `${base}/livros/${book.slug}`,
              },
            ],
          },
        ],
      };
    }
  }

  if (pathname === '/categorias') {
    return {
      status: 200,
      title: 'Categorias | Glaucia Freitas',
      description:
        'Explore todas as categorias de conteúdo sobre emagrecimento consciente, saúde emocional, bem-estar integral e autoconhecimento.',
      canonicalUrl: `${base}/categorias`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Categorias de conteúdo',
          url: `${base}/categorias`,
          inLanguage: 'pt-BR',
        },
      ],
    };
  }

  if (pathname.startsWith('/categorias/')) {
    const slug = decodeURIComponent(pathname.slice('/categorias/'.length));
    const category = store.categories.find((c) => c.slug === slug);
    if (category) {
      return {
        status: 200,
        title: `${category.name} | Categorias | Glaucia Freitas`,
        description: category.description,
        canonicalUrl: `${base}/categorias/${category.slug}`,
        ogType: 'website',
        ogImage: absUrl(base, category.image_url) || defaultOg,
        robots: 'index, follow',
        jsonLd: [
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
        ],
      };
    }
  }

  if (pathname === '/artigos') {
    return {
      status: 200,
      title: 'Artigos e Reflexões | Glaucia Freitas',
      description:
        'Leituras sobre emagrecimento consciente, saúde emocional, bem-estar integrativo e desenvolvimento pessoal.',
      canonicalUrl: `${base}/artigos`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [],
    };
  }

  if (pathname.startsWith('/artigos/')) {
    const slug = decodeURIComponent(pathname.slice('/artigos/'.length));
    const article = store.articles.find(
      (a) => a.slug === slug && isArticlePubliclyVisible(a, now)
    );
    if (article) {
      return {
        status: 200,
        title: article.seo_title || `${article.title} | Glaucia Freitas`,
        description: article.seo_description || article.excerpt,
        canonicalUrl: `${base}/artigos/${article.slug}`,
        ogType: 'article',
        ogImage: absUrl(base, article.featured_image_url) || defaultOg,
        robots: 'index, follow',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: article.seo_description || article.excerpt,
            image: absUrl(base, article.featured_image_url) || undefined,
            datePublished: article.published_at || article.created_at,
            dateModified: article.updated_at,
            inLanguage: 'pt-BR',
            author: {
              '@type': 'Person',
              name: article.author_name || 'Glaucia Freitas',
              url: `${base}/sobre-glaucia-freitas`,
            },
            mainEntityOfPage: `${base}/artigos/${article.slug}`,
          },
        ],
      };
    }
  }

  if (pathname === '/sobre-glaucia-freitas') {
    return {
      status: 200,
      title: 'Sobre Glaucia Freitas | Autora',
      description: store.settings.institutional_description,
      canonicalUrl: `${base}/sobre-glaucia-freitas`,
      ogType: 'profile',
      ogImage: absUrl(base, store.settings.author_photo_url) || defaultOg,
      robots: 'index, follow',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Glaucia Freitas',
          url: `${base}/sobre-glaucia-freitas`,
          description: store.settings.institutional_description,
        },
      ],
    };
  }

  if (pathname === '/contato') {
    return {
      status: 200,
      title: 'Contato | Glaucia Freitas',
      description:
        'Entre em contato com a equipe editorial de Glaucia Freitas para dúvidas sobre os livros, parcerias ou mensagens de leitores.',
      canonicalUrl: `${base}/contato`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [],
    };
  }

  if (pathname === '/politica-de-privacidade') {
    return {
      status: 200,
      title: 'Política de Privacidade | Glaucia Freitas',
      description:
        'Informações sobre coleta e uso de dados no website oficial da autora Glaucia Freitas.',
      canonicalUrl: `${base}/politica-de-privacidade`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [],
    };
  }

  if (pathname === '/termos-de-uso') {
    return {
      status: 200,
      title: 'Termos de Uso | Glaucia Freitas',
      description:
        'Termos e condições de navegação e uso dos conteúdos do site oficial de Glaucia Freitas.',
      canonicalUrl: `${base}/termos-de-uso`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'index, follow',
      jsonLd: [],
    };
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return {
      status: 200,
      title: 'Painel editorial | Glaucia Freitas',
      description: 'Área restrita de administração de conteúdos.',
      canonicalUrl: `${base}/admin`,
      ogType: 'website',
      ogImage: defaultOg,
      robots: 'noindex, nofollow',
      jsonLd: [],
    };
  }

  return {
    status: 404,
    title: 'Página não encontrada | Glaucia Freitas',
    description: 'A página solicitada não foi encontrada.',
    canonicalUrl: `${base}${pathname}`,
    ogType: 'website',
    ogImage: defaultOg,
    robots: 'noindex, nofollow',
    jsonLd: [],
  };
}

export function injectSeoIntoHtml(html: string, meta: RouteSeoMeta): string {
  const safeTitle = escapeAttr(meta.title);
  const safeDesc = escapeAttr(meta.description);
  const safeCanonical = escapeAttr(meta.canonicalUrl);
  const safeOgImage = escapeAttr(meta.ogImage);
  const safeOgType = escapeAttr(meta.ogType);
  const safeRobots = escapeAttr(meta.robots);

  let output = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[^>]*>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(/<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="${safeRobots}" />`)
    .replace(
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" href="${safeCanonical}" />`
    )
    .replace(
      /<meta\s+property="og:type"[^>]*>/i,
      `<meta property="og:type" content="${safeOgType}" />`
    )
    .replace(
      /<meta\s+property="og:title"[^>]*>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[^>]*>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"[^>]*>/i,
      `<meta property="og:url" content="${safeCanonical}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[^>]*>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[^>]*>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );

  const extraTags: string[] = [];
  if (safeOgImage) {
    extraTags.push(`<meta property="og:image" content="${safeOgImage}" />`);
    extraTags.push(`<meta name="twitter:image" content="${safeOgImage}" />`);
  }
  for (const block of meta.jsonLd) {
    const safeJson = JSON.stringify(block).replace(/</g, '\\u003c');
    extraTags.push(`<script type="application/ld+json" data-editorial-jsonld="true">${safeJson}</script>`);
  }

  if (extraTags.length > 0) {
    output = output.replace('</head>', `    ${extraTags.join('\n    ')}\n  </head>`);
  }

  return output;
}
