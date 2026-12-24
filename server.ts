import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  isSafeExternalUrl,
  isSafeImageUrl,
  slugifyPtBr,
  type Article,
  type ArticleStatus,
  type Book,
  type BookStatus,
  type ContactMessage,
  type SiteSettings,
} from './shared/types.ts';
import { sanitizeEditorialHtml } from './shared/sanitize.ts';
import {
  authenticateAdmin,
  checkLoginRateLimit,
  clearLoginRateLimit,
  extractBearerToken,
  getAuthStatus,
  requireAdmin,
  revokeSession,
  setupInitialAdmin,
  verifyRequestSession,
  type AuthedRequest,
} from './server/auth.ts';
import { injectSeoIntoHtml, resolveRouteSeo } from './server/seo.ts';
import { isArticlePubliclyVisible, loadStore, saveStore } from './server/store.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_BOOKS_DIR = path.resolve(process.cwd(), 'public', 'images', 'books');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(PUBLIC_BOOKS_DIR)) {
  fs.mkdirSync(PUBLIC_BOOKS_DIR, { recursive: true });
}

const app = express();
app.set('trust proxy', 1);

// Basic security headers (avoid X-Frame-Options so iframe preview works cleanly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '8mb' }));

// Contact rate limiting
const contactRate = new Map<string, { count: number; resetAt: number }>();
function allowContact(ip: string): boolean {
  const now = Date.now();
  const entry = contactRate.get(ip);
  if (!entry || entry.resetAt <= now) {
    contactRate.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanStringList(val: unknown, maxItems = 15, maxLen = 200): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => cleanText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validateImageBytes(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Serve uploaded images safely with path traversal confinement
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(403).end();
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Dynamic robots.txt
app.get('/robots.txt', (_req: Request, res: Response) => {
  const store = loadStore();
  const baseUrl = (store.settings.canonical_url || 'https://glauciafreitas.vercel.app').replace(
    /\/+$/,
    ''
  );
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n')
  );
});

// Dynamic XML sitemap
app.get('/sitemap.xml', (_req: Request, res: Response) => {
  const store = loadStore();
  const baseUrl = (store.settings.canonical_url || 'https://glauciafreitas.vercel.app').replace(
    /\/+$/,
    ''
  );
  const now = Date.now();
  const staticRoutes = [
    { loc: '/', changefreq: 'weekly', priority: '1.0' },
    { loc: '/livros', changefreq: 'weekly', priority: '0.9' },
    { loc: '/categorias', changefreq: 'weekly', priority: '0.8' },
    { loc: '/sobre-glaucia-freitas', changefreq: 'monthly', priority: '0.8' },
    { loc: '/artigos', changefreq: 'daily', priority: '0.9' },
    { loc: '/contato', changefreq: 'monthly', priority: '0.6' },
  ];

  const publishedBooks = store.books
    .filter((b) => b.status === 'published')
    .map((b) => ({
      loc: `/livros/${encodeURIComponent(b.slug)}`,
      lastmod: b.updated_at,
      changefreq: 'monthly',
      priority: '0.9',
    }));

  const categoryRoutes = store.categories.map((c) => ({
    loc: `/categorias/${encodeURIComponent(c.slug)}`,
    changefreq: 'weekly',
    priority: '0.8',
  }));

  const publishedArticles = store.articles
    .filter((a) => isArticlePubliclyVisible(a, now))
    .map((a) => ({
      loc: `/artigos/${encodeURIComponent(a.slug)}`,
      lastmod: a.updated_at,
      changefreq: 'monthly',
      priority: '0.8',
    }));

  const urls: Array<{ loc: string; lastmod?: string; changefreq: string; priority: string }> = [
    ...staticRoutes,
    ...publishedBooks,
    ...categoryRoutes,
    ...publishedArticles,
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((u) => {
    const lastmodTag = u.lastmod ? `<lastmod>${escapeXml(u.lastmod)}</lastmod>` : '';
    return `  <url><loc>${escapeXml(baseUrl + u.loc)}</loc>${lastmodTag}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
  })
  .join('\n')}
</urlset>`;

  res.type('application/xml').send(xml);
});

// ========================
// PUBLIC API
// ========================
app.get('/api/public/site', (_req: Request, res: Response) => {
  const store = loadStore();
  const now = Date.now();
  const books = [...store.books]
    .filter((b) => b.status === 'published')
    .sort((a, b) => a.display_order - b.display_order);
  const categories = [...store.categories].sort((a, b) => a.display_order - b.display_order);
  const recentArticles = [...store.articles]
    .filter((a) => isArticlePubliclyVisible(a, now))
    .sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    )
    .slice(0, 3);

  res.json({
    settings: store.settings,
    categories,
    books,
    recentArticles,
  });
});

app.get('/api/public/books', (_req: Request, res: Response) => {
  const store = loadStore();
  const books = [...store.books]
    .filter((b) => b.status === 'published')
    .sort((a, b) => a.display_order - b.display_order);
  res.json({ books });
});

app.get('/api/public/books/:slug', (req: Request, res: Response) => {
  const store = loadStore();
  const slug = String(req.params.slug || '');
  const book = store.books.find((b) => b.slug === slug && b.status === 'published');
  if (!book) {
    res.status(404).json({ error: 'Livro não encontrado.' });
    return;
  }
  const otherBooks = [...store.books]
    .filter((b) => b.id !== book.id && b.status === 'published')
    .sort((a, b) => a.display_order - b.display_order);
  res.json({ book, otherBooks });
});

app.get('/api/public/articles', (req: Request, res: Response) => {
  const store = loadStore();
  const now = Date.now();
  const categorySlug = cleanText(req.query.categoria, 100);
  const search = cleanText(req.query.busca, 120).toLowerCase();

  let articles = store.articles.filter((a) => isArticlePubliclyVisible(a, now));

  if (categorySlug) {
    const cat = store.categories.find((c) => c.slug === categorySlug);
    if (cat) {
      articles = articles.filter((a) => a.category_id === cat.id);
    } else {
      articles = [];
    }
  }

  if (search) {
    articles = articles.filter(
      (a) =>
        a.title.toLowerCase().includes(search) ||
        a.excerpt.toLowerCase().includes(search) ||
        a.keywords.some((k) => k.toLowerCase().includes(search))
    );
  }

  articles.sort(
    (a, b) =>
      new Date(b.published_at || b.created_at).getTime() -
      new Date(a.published_at || a.created_at).getTime()
  );

  res.json({
    articles,
    categories: [...store.categories].sort((a, b) => a.display_order - b.display_order),
  });
});

app.get('/api/public/articles/:slug', (req: Request, res: Response) => {
  const store = loadStore();
  const now = Date.now();
  const slug = String(req.params.slug || '');
  const article = store.articles.find(
    (a) => a.slug === slug && isArticlePubliclyVisible(a, now)
  );
  if (!article) {
    res.status(404).json({ error: 'Artigo não encontrado.' });
    return;
  }
  const category = store.categories.find((c) => c.id === article.category_id) || null;
  const related = store.articles
    .filter((a) => a.id !== article.id && isArticlePubliclyVisible(a, now))
    .sort((a, b) => {
      const sameCatA = a.category_id === article.category_id ? 1 : 0;
      const sameCatB = b.category_id === article.category_id ? 1 : 0;
      if (sameCatA !== sameCatB) return sameCatB - sameCatA;
      return (
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
      );
    })
    .slice(0, 3);

  res.json({ article, category, related });
});

app.post('/api/public/contact', (req: Request, res: Response) => {
  const ip = getClientIp(req);
  if (!allowContact(ip)) {
    res
      .status(429)
      .json({ error: 'Muitas mensagens enviadas em pouco tempo. Tente novamente mais tarde.' });
    return;
  }

  const name = cleanText(req.body?.name, 120);
  const email = cleanText(req.body?.email, 160);
  const subject = cleanText(req.body?.subject, 160);
  const message = cleanText(req.body?.message, 3000);

  if (name.length < 2) {
    res.status(400).json({ error: 'Informe seu nome.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Informe um e-mail válido.' });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ error: 'Escreva uma mensagem com pelo menos 10 caracteres.' });
    return;
  }

  const store = loadStore();
  const entry: ContactMessage = {
    id: `msg-${crypto.randomUUID()}`,
    name,
    email,
    subject: subject || 'Contato pelo site',
    message,
    read: false,
    created_at: new Date().toISOString(),
  };
  store.messages.unshift(entry);
  saveStore(store);

  res.status(201).json({ ok: true, id: entry.id });
});

// ========================
// ADMIN AUTH API
// ========================
app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
  res.json(getAuthStatus());
});

app.post('/api/admin/auth/setup', (req: Request, res: Response) => {
  const email = cleanText(req.body?.email, 160);
  const name = cleanText(req.body?.name, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = setupInitialAdmin(email, name, password);
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({ token: result.token, user: result.user });
});

app.post('/api/admin/auth/login', (req: Request, res: Response) => {
  const ip = getClientIp(req);
  if (!checkLoginRateLimit(ip)) {
    res.status(429).json({
      error: 'Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.',
    });
    return;
  }
  const email = cleanText(req.body?.email, 160);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const result = authenticateAdmin(email, password);
  if ('error' in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  clearLoginRateLimit(ip);
  res.json({ token: result.token, user: result.user });
});

app.get('/api/admin/auth/me', (req: Request, res: Response) => {
  const user = verifyRequestSession(req);
  if (!user) {
    res.status(401).json({ error: 'Não autenticado.' });
    return;
  }
  res.json({ user });
});

app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) revokeSession(token);
  res.json({ ok: true });
});

// ========================
// PROTECTED ADMIN API
// ========================
app.get('/api/admin/dashboard', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const totalBooks = store.books.length;
  const publishedBooks = store.books.filter((b) => b.status === 'published').length;
  const totalArticles = store.articles.length;
  const publishedArticles = store.articles.filter((a) => a.status === 'published').length;
  const draftArticles = store.articles.filter((a) => a.status === 'draft').length;
  const scheduledArticles = store.articles.filter((a) => a.status === 'scheduled').length;
  const unreadMessages = store.messages.filter((m) => !m.read).length;

  res.json({
    stats: {
      totalBooks,
      publishedBooks,
      totalArticles,
      publishedArticles,
      draftArticles,
      scheduledArticles,
      unreadMessages,
    },
    categories: store.categories,
  });
});

// Articles CRUD
app.get('/api/admin/articles', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const statusFilter = cleanText(req.query.status, 30);
  const categoryFilter = cleanText(req.query.category, 80);
  const search = cleanText(req.query.search, 120).toLowerCase();

  let list = [...store.articles];
  if (statusFilter && ['draft', 'published', 'scheduled'].includes(statusFilter)) {
    list = list.filter((a) => a.status === statusFilter);
  }
  if (categoryFilter) {
    list = list.filter((a) => a.category_id === categoryFilter);
  }
  if (search) {
    list = list.filter(
      (a) =>
        a.title.toLowerCase().includes(search) ||
        a.excerpt.toLowerCase().includes(search) ||
        a.slug.toLowerCase().includes(search)
    );
  }

  list.sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );
  res.json({ articles: list, categories: store.categories });
});

app.post('/api/admin/articles', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const title = cleanText(req.body?.title, 200);
  if (!title) {
    res.status(400).json({ error: 'O título do artigo é obrigatório.' });
    return;
  }

  const rawSlug = cleanText(req.body?.slug, 180) || title;
  let slug = slugifyPtBr(rawSlug);
  if (!slug) slug = `artigo-${Date.now()}`;
  if (store.articles.some((a) => a.slug === slug)) {
    res.status(409).json({ error: 'Já existe um artigo com este slug.' });
    return;
  }

  const statusInput = cleanText(req.body?.status, 20);
  const status: ArticleStatus = ['draft', 'published', 'scheduled'].includes(statusInput)
    ? (statusInput as ArticleStatus)
    : 'draft';

  const now = new Date().toISOString();
  let publishedAt: string | null = null;
  if (status === 'published') {
    const provided = cleanText(req.body?.published_at, 40);
    publishedAt = provided && !Number.isNaN(new Date(provided).getTime()) ? new Date(provided).toISOString() : now;
  } else if (status === 'scheduled') {
    const provided = cleanText(req.body?.published_at, 40);
    if (!provided || Number.isNaN(new Date(provided).getTime())) {
      res.status(400).json({ error: 'Informe uma data e hora válidas para agendar.' });
      return;
    }
    publishedAt = new Date(provided).toISOString();
  }

  const categoryId = cleanText(req.body?.category_id, 80);
  const validCategory = store.categories.some((c) => c.id === categoryId)
    ? categoryId
    : store.categories[0]?.id || '';

  const featuredImage = cleanText(req.body?.featured_image_url, 500);
  const safeFeatured = featuredImage && isSafeImageUrl(featuredImage) ? featuredImage : '';

  const article: Article = {
    id: `art-${crypto.randomUUID()}`,
    title,
    subtitle: cleanText(req.body?.subtitle, 280),
    slug,
    excerpt: cleanText(req.body?.excerpt, 500),
    content: sanitizeEditorialHtml(typeof req.body?.content === 'string' ? req.body.content : ''),
    featured_image_url: safeFeatured,
    category_id: validCategory,
    author_name: cleanText(req.body?.author_name, 100) || 'Glaucia Freitas',
    published_at: publishedAt,
    status,
    seo_title: cleanText(req.body?.seo_title, 180) || `${title} | Glaucia Freitas`,
    seo_description: cleanText(req.body?.seo_description, 320),
    keywords: cleanStringList(req.body?.keywords, 12, 60),
    created_at: now,
    updated_at: now,
  };

  store.articles.unshift(article);
  saveStore(store);
  res.status(201).json({ article });
});

app.put('/api/admin/articles/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const idx = store.articles.findIndex((a) => a.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Artigo não encontrado.' });
    return;
  }

  const current = store.articles[idx];
  const title = cleanText(req.body?.title, 200) || current.title;
  const rawSlug = cleanText(req.body?.slug, 180) || current.slug;
  const slug = slugifyPtBr(rawSlug) || current.slug;

  if (store.articles.some((a) => a.slug === slug && a.id !== id)) {
    res.status(409).json({ error: 'Já existe outro artigo com este slug.' });
    return;
  }

  const statusInput = cleanText(req.body?.status, 20);
  const status: ArticleStatus = ['draft', 'published', 'scheduled'].includes(statusInput)
    ? (statusInput as ArticleStatus)
    : current.status;

  let publishedAt: string | null = current.published_at;
  if (status === 'published') {
    const provided = cleanText(req.body?.published_at, 40);
    if (provided && !Number.isNaN(new Date(provided).getTime())) {
      publishedAt = new Date(provided).toISOString();
    } else if (!publishedAt) {
      publishedAt = new Date().toISOString();
    }
  } else if (status === 'scheduled') {
    const provided = cleanText(req.body?.published_at, 40);
    if (!provided || Number.isNaN(new Date(provided).getTime())) {
      res.status(400).json({ error: 'Informe uma data e hora válidas para agendar.' });
      return;
    }
    publishedAt = new Date(provided).toISOString();
  } else {
    publishedAt = null;
  }

  const categoryId = cleanText(req.body?.category_id, 80);
  const validCategory = store.categories.some((c) => c.id === categoryId)
    ? categoryId
    : current.category_id;

  const rawFeatured =
    typeof req.body?.featured_image_url === 'string'
      ? req.body.featured_image_url.trim()
      : current.featured_image_url;
  const featuredImage = rawFeatured && isSafeImageUrl(rawFeatured) ? rawFeatured : '';

  const updated: Article = {
    ...current,
    title,
    subtitle:
      typeof req.body?.subtitle === 'string' ? cleanText(req.body.subtitle, 280) : current.subtitle,
    slug,
    excerpt:
      typeof req.body?.excerpt === 'string' ? cleanText(req.body.excerpt, 500) : current.excerpt,
    content:
      typeof req.body?.content === 'string'
        ? sanitizeEditorialHtml(req.body.content)
        : current.content,
    featured_image_url: featuredImage,
    category_id: validCategory,
    author_name: cleanText(req.body?.author_name, 100) || current.author_name,
    published_at: publishedAt,
    status,
    seo_title:
      typeof req.body?.seo_title === 'string'
        ? cleanText(req.body.seo_title, 180)
        : current.seo_title,
    seo_description:
      typeof req.body?.seo_description === 'string'
        ? cleanText(req.body.seo_description, 320)
        : current.seo_description,
    keywords: Array.isArray(req.body?.keywords)
      ? cleanStringList(req.body.keywords, 12, 60)
      : current.keywords,
    updated_at: new Date().toISOString(),
  };

  store.articles[idx] = updated;
  saveStore(store);
  res.json({ article: updated });
});

app.delete('/api/admin/articles/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const next = store.articles.filter((a) => a.id !== id);
  if (next.length === store.articles.length) {
    res.status(404).json({ error: 'Artigo não encontrado.' });
    return;
  }
  store.articles = next;
  saveStore(store);
  res.json({ ok: true });
});

// Books CRUD
app.get('/api/admin/books', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const books = [...store.books].sort((a, b) => a.display_order - b.display_order);
  res.json({ books });
});

app.post('/api/admin/books', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const title = cleanText(req.body?.title, 200);
  if (!title) {
    res.status(400).json({ error: 'O título do livro é obrigatório.' });
    return;
  }

  const slug = slugifyPtBr(cleanText(req.body?.slug, 180) || title);
  if (!slug || store.books.some((b) => b.slug === slug)) {
    res.status(409).json({ error: 'Já existe um livro com este slug.' });
    return;
  }

  const rawAmazon = cleanText(req.body?.amazon_url, 500);
  const rawGoogle = cleanText(req.body?.google_play_url, 500);
  if (rawAmazon && !isSafeExternalUrl(rawAmazon)) {
    res.status(400).json({ error: 'O link da Amazon precisa começar com https:// ou http://.' });
    return;
  }
  if (rawGoogle && !isSafeExternalUrl(rawGoogle)) {
    res
      .status(400)
      .json({ error: 'O link do Google Play Livros precisa começar com https:// ou http://.' });
    return;
  }

  const rawCover = cleanText(req.body?.cover_url, 500);
  const safeCover = rawCover && isSafeImageUrl(rawCover) ? rawCover : `/images/books/${slug}.jpg`;

  const themeInput = cleanText(req.body?.cover_theme, 20);
  const coverTheme: Book['cover_theme'] = ['forest', 'navy', 'sage'].includes(themeInput)
    ? (themeInput as Book['cover_theme'])
    : 'forest';

  const statusInput = cleanText(req.body?.status, 20);
  const status: BookStatus = statusInput === 'draft' ? 'draft' : 'published';

  const now = new Date().toISOString();
  const book: Book = {
    id: `book-${crypto.randomUUID()}`,
    title,
    subtitle: cleanText(req.body?.subtitle, 260),
    slug,
    category: cleanText(req.body?.category, 100) || 'Desenvolvimento pessoal',
    short_description: cleanText(req.body?.short_description, 400),
    commercial_description: cleanText(req.body?.commercial_description, 1500),
    content_presentation: cleanText(req.body?.content_presentation, 2500),
    themes: cleanStringList(req.body?.themes, 15, 100),
    target_audience: cleanStringList(req.body?.target_audience, 10, 260),
    reading_benefits: cleanStringList(req.body?.reading_benefits, 10, 260),
    cover_url: safeCover,
    cover_theme: coverTheme,
    amazon_url: rawAmazon,
    google_play_url: rawGoogle,
    display_order: Number(req.body?.display_order) || store.books.length + 1,
    status,
    created_at: now,
    updated_at: now,
  };

  store.books.push(book);
  saveStore(store);
  res.status(201).json({ book });
});

app.put('/api/admin/books/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const idx = store.books.findIndex((b) => b.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Livro não encontrado.' });
    return;
  }

  const current = store.books[idx];
  const title = cleanText(req.body?.title, 200) || current.title;
  const slug = slugifyPtBr(cleanText(req.body?.slug, 180) || current.slug) || current.slug;

  if (store.books.some((b) => b.slug === slug && b.id !== id)) {
    res.status(409).json({ error: 'Já existe outro livro com este slug.' });
    return;
  }

  const rawAmazon =
    typeof req.body?.amazon_url === 'string'
      ? req.body.amazon_url.trim()
      : current.amazon_url;
  const rawGoogle =
    typeof req.body?.google_play_url === 'string'
      ? req.body.google_play_url.trim()
      : current.google_play_url;

  if (rawAmazon && !isSafeExternalUrl(rawAmazon)) {
    res.status(400).json({ error: 'O link da Amazon precisa começar com https:// ou http://.' });
    return;
  }
  if (rawGoogle && !isSafeExternalUrl(rawGoogle)) {
    res
      .status(400)
      .json({ error: 'O link do Google Play Livros precisa começar com https:// ou http://.' });
    return;
  }

  const rawCover =
    typeof req.body?.cover_url === 'string' ? req.body.cover_url.trim() : current.cover_url;
  if (rawCover && !isSafeImageUrl(rawCover)) {
    res.status(400).json({ error: 'Endereço de imagem de capa inválido.' });
    return;
  }

  const themeInput = cleanText(req.body?.cover_theme, 20);
  const coverTheme: Book['cover_theme'] = ['forest', 'navy', 'sage'].includes(themeInput)
    ? (themeInput as Book['cover_theme'])
    : current.cover_theme;

  const statusInput = cleanText(req.body?.status, 20);
  const status: BookStatus = ['published', 'draft'].includes(statusInput)
    ? (statusInput as BookStatus)
    : current.status;

  const updated: Book = {
    ...current,
    title,
    subtitle:
      typeof req.body?.subtitle === 'string' ? cleanText(req.body.subtitle, 260) : current.subtitle,
    slug,
    category:
      typeof req.body?.category === 'string'
        ? cleanText(req.body.category, 100) || current.category
        : current.category,
    short_description:
      typeof req.body?.short_description === 'string'
        ? cleanText(req.body.short_description, 400)
        : current.short_description,
    commercial_description:
      typeof req.body?.commercial_description === 'string'
        ? cleanText(req.body.commercial_description, 1500)
        : current.commercial_description,
    content_presentation:
      typeof req.body?.content_presentation === 'string'
        ? cleanText(req.body.content_presentation, 2500)
        : current.content_presentation,
    themes: Array.isArray(req.body?.themes)
      ? cleanStringList(req.body.themes, 15, 100)
      : current.themes,
    target_audience: Array.isArray(req.body?.target_audience)
      ? cleanStringList(req.body.target_audience, 10, 260)
      : current.target_audience,
    reading_benefits: Array.isArray(req.body?.reading_benefits)
      ? cleanStringList(req.body.reading_benefits, 10, 260)
      : current.reading_benefits,
    cover_url: rawCover,
    cover_theme: coverTheme,
    amazon_url: rawAmazon,
    google_play_url: rawGoogle,
    display_order:
      Number.isFinite(Number(req.body?.display_order)) && Number(req.body?.display_order) > 0
        ? Math.floor(Number(req.body.display_order))
        : current.display_order,
    status,
    updated_at: new Date().toISOString(),
  };

  store.books[idx] = updated;
  saveStore(store);
  res.json({ book: updated });
});

app.delete('/api/admin/books/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const next = store.books.filter((b) => b.id !== id);
  if (next.length === store.books.length) {
    res.status(404).json({ error: 'Livro não encontrado.' });
    return;
  }
  store.books = next;
  saveStore(store);
  res.json({ ok: true });
});

// Site settings
app.get('/api/admin/settings', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const store = loadStore();
  res.json({ settings: store.settings });
});

app.put('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const cur = store.settings;

  const validateOptionalUrl = (val: unknown, fallback: string): string | null => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    if (!trimmed) return '';
    return isSafeExternalUrl(trimmed) ? trimmed : null;
  };

  const canonical = validateOptionalUrl(req.body?.canonical_url, cur.canonical_url);
  const instagram = validateOptionalUrl(req.body?.social_instagram, cur.social_instagram);
  const facebook = validateOptionalUrl(req.body?.social_facebook, cur.social_facebook);
  const youtube = validateOptionalUrl(req.body?.social_youtube, cur.social_youtube);
  const linkedin = validateOptionalUrl(req.body?.social_linkedin, cur.social_linkedin);

  if (
    canonical === null ||
    instagram === null ||
    facebook === null ||
    youtube === null ||
    linkedin === null
  ) {
    res.status(400).json({ error: 'Todos os links devem começar com https:// ou http://.' });
    return;
  }

  const rawAuthorPhoto =
    typeof req.body?.author_photo_url === 'string'
      ? req.body.author_photo_url.trim()
      : cur.author_photo_url;
  const rawOg =
    typeof req.body?.default_og_image_url === 'string'
      ? req.body.default_og_image_url.trim()
      : cur.default_og_image_url;

  if ((rawAuthorPhoto && !isSafeImageUrl(rawAuthorPhoto)) || (rawOg && !isSafeImageUrl(rawOg))) {
    res.status(400).json({ error: 'Endereço de imagem inválido.' });
    return;
  }

  const contactEmail =
    typeof req.body?.contact_email === 'string'
      ? req.body.contact_email.trim().slice(0, 160)
      : cur.contact_email;
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    res.status(400).json({ error: 'E-mail de contato inválido.' });
    return;
  }

  const updated: SiteSettings = {
    brand_name: cleanText(req.body?.brand_name, 120) || cur.brand_name,
    slogan: cleanText(req.body?.slogan, 200) || cur.slogan,
    institutional_description:
      typeof req.body?.institutional_description === 'string'
        ? cleanText(req.body.institutional_description, 800)
        : cur.institutional_description,
    contact_email: contactEmail,
    canonical_url: canonical || cur.canonical_url,
    author_photo_url: rawAuthorPhoto,
    social_instagram: instagram,
    social_facebook: facebook,
    social_youtube: youtube,
    social_linkedin: linkedin,
    seo_default_title:
      typeof req.body?.seo_default_title === 'string'
        ? cleanText(req.body.seo_default_title, 160)
        : cur.seo_default_title,
    seo_default_description:
      typeof req.body?.seo_default_description === 'string'
        ? cleanText(req.body.seo_default_description, 300)
        : cur.seo_default_description,
    default_og_image_url: rawOg,
    updated_at: new Date().toISOString(),
  };

  store.settings = updated;
  saveStore(store);
  res.json({ settings: updated });
});

// Contact messages inbox
app.get('/api/admin/messages', requireAdmin, (_req: AuthedRequest, res: Response) => {
  const store = loadStore();
  res.json({ messages: store.messages });
});

app.patch('/api/admin/messages/:id/read', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const msg = store.messages.find((m) => m.id === id);
  if (!msg) {
    res.status(404).json({ error: 'Mensagem não encontrada.' });
    return;
  }
  msg.read = Boolean(req.body?.read ?? true);
  saveStore(store);
  res.json({ message: msg });
});

app.delete('/api/admin/messages/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
  const store = loadStore();
  const id = String(req.params.id || '');
  const next = store.messages.filter((m) => m.id !== id);
  if (next.length === store.messages.length) {
    res.status(404).json({ error: 'Mensagem não encontrada.' });
    return;
  }
  store.messages = next;
  saveStore(store);
  res.json({ ok: true });
});

// Secure image upload (JSON base64 dataUrl validated by magic bytes, max 5MB)
app.post('/api/admin/upload', requireAdmin, (req: AuthedRequest, res: Response) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Formato inválido. Envie uma imagem JPG, PNG ou WebP.' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'A imagem deve ter no máximo 5 MB.' });
    return;
  }

  const detected = validateImageBytes(buffer);
  if (!detected) {
    res.status(400).json({ error: 'Conteúdo de arquivo não corresponde a uma imagem válida.' });
    return;
  }

  const filename = `${crypto.randomUUID()}.${detected}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Caminho de arquivo inválido.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/uploads/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        /\.[a-zA-Z0-9]+$/.test(req.path)
      ) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const seo = resolveRouteSeo(req.path, loadStore());
        const html = injectSeoIntoHtml(transformed, seo);
        res.status(seo.status).type('text/html').send(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const templatePath = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota não encontrada.' });
        return;
      }
      const template = fs.readFileSync(templatePath, 'utf8');
      const seo = resolveRouteSeo(req.path, loadStore());
      const html = injectSeoIntoHtml(template, seo);
      res.status(seo.status).type('text/html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
