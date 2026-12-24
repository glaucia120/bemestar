import type {
  AdminUser,
  Article,
  Book,
  Category,
  ContactMessage,
  DashboardStats,
  SiteSettings,
} from '../../shared/types.ts';
import { INITIAL_ARTICLES } from '../data/articles.ts';
import { INITIAL_BOOKS } from '../data/books.ts';
import { INITIAL_CATEGORIES } from '../data/categories.ts';
import { INITIAL_SITE_SETTINGS } from '../data/site.ts';

export interface PublicSitePayload {
  settings: SiteSettings;
  categories: Category[];
  books: Book[];
  recentArticles: Article[];
}

function isArticleVisible(article: Article, nowMs = Date.now()): boolean {
  if (article.status === 'published') return true;
  if (article.status === 'scheduled' && article.published_at) {
    const t = new Date(article.published_at).getTime();
    return !Number.isNaN(t) && t <= nowMs;
  }
  return false;
}

function getLocalSitePayload(): PublicSitePayload {
  const now = Date.now();
  const books = [...INITIAL_BOOKS]
    .filter((b) => b.status === 'published')
    .sort((a, b) => a.display_order - b.display_order);
  const categories = [...INITIAL_CATEGORIES].sort((a, b) => a.display_order - b.display_order);
  const recentArticles = [...INITIAL_ARTICLES]
    .filter((a) => isArticleVisible(a, now))
    .sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    )
    .slice(0, 3);
  return {
    settings: INITIAL_SITE_SETTINGS,
    categories,
    books,
    recentArticles,
  };
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json');
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (!isJsonResponse(res)) {
    throw new Error(
      'O servidor de administração não está disponível neste ambiente estático.'
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : 'Não foi possível concluir a solicitação.';
    throw new Error(message);
  }
  return data as T;
}

/**
 * Fetches public JSON from the Express API when running with a backend server.
 * When deployed as a static Vite site (e.g., Vercel), where /api/* is absent or
 * returns HTML/404, gracefully falls back to the bundled local content modules.
 */
async function fetchPublicJsonWithFallback<T>(url: string, fallback: () => T): Promise<T> {
  try {
    const res = await fetch(url);
    if (res.ok && isJsonResponse(res)) {
      return (await res.json()) as T;
    }
    if (res.status === 404 && isJsonResponse(res)) {
      const data = await res.json().catch(() => ({}));
      throw new Error(
        data && typeof data.error === 'string' ? data.error : 'Conteúdo não encontrado.'
      );
    }
  } catch (err) {
    if (
      err instanceof Error &&
      err.message !== 'Failed to fetch' &&
      !err.message.startsWith('NetworkError') &&
      (err.message === 'Livro não encontrado.' ||
        err.message === 'Artigo não encontrado.' ||
        err.message === 'Conteúdo não encontrado.')
    ) {
      throw err;
    }
  }
  return fallback();
}

function authHeaders(token: string | null): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // Public (API-first with bundled local data fallback for static hosting like Vercel)
  getSite: () => fetchPublicJsonWithFallback<PublicSitePayload>('/api/public/site', getLocalSitePayload),
  getBooks: () =>
    fetchPublicJsonWithFallback<{ books: Book[] }>('/api/public/books', () => ({
      books: [...INITIAL_BOOKS]
        .filter((b) => b.status === 'published')
        .sort((a, b) => a.display_order - b.display_order),
    })),
  getBook: (slug: string) =>
    fetchPublicJsonWithFallback<{ book: Book; otherBooks: Book[] }>(
      `/api/public/books/${encodeURIComponent(slug)}`,
      () => {
        const book = INITIAL_BOOKS.find((b) => b.slug === slug && b.status === 'published');
        if (!book) {
          throw new Error('Livro não encontrado.');
        }
        const otherBooks = [...INITIAL_BOOKS]
          .filter((b) => b.id !== book.id && b.status === 'published')
          .sort((a, b) => a.display_order - b.display_order);
        return { book, otherBooks };
      }
    ),
  getArticles: (params?: { categoria?: string; busca?: string }) => {
    const q = new URLSearchParams();
    if (params?.categoria) q.set('categoria', params.categoria);
    if (params?.busca) q.set('busca', params.busca);
    const qs = q.toString();
    return fetchPublicJsonWithFallback<{ articles: Article[]; categories: Category[] }>(
      `/api/public/articles${qs ? `?${qs}` : ''}`,
      () => {
        const now = Date.now();
        let articles = INITIAL_ARTICLES.filter((a) => isArticleVisible(a, now));
        if (params?.categoria) {
          const cat = INITIAL_CATEGORIES.find((c) => c.slug === params.categoria);
          articles = cat ? articles.filter((a) => a.category_id === cat.id) : [];
        }
        if (params?.busca) {
          const needle = params.busca.toLowerCase();
          articles = articles.filter(
            (a) =>
              a.title.toLowerCase().includes(needle) ||
              a.excerpt.toLowerCase().includes(needle) ||
              a.keywords.some((k) => k.toLowerCase().includes(needle))
          );
        }
        articles.sort(
          (a, b) =>
            new Date(b.published_at || b.created_at).getTime() -
            new Date(a.published_at || a.created_at).getTime()
        );
        return {
          articles,
          categories: [...INITIAL_CATEGORIES].sort((a, b) => a.display_order - b.display_order),
        };
      }
    );
  },
  getArticle: (slug: string) =>
    fetchPublicJsonWithFallback<{ article: Article; category: Category | null; related: Article[] }>(
      `/api/public/articles/${encodeURIComponent(slug)}`,
      () => {
        const now = Date.now();
        const article = INITIAL_ARTICLES.find(
          (a) => a.slug === slug && isArticleVisible(a, now)
        );
        if (!article) {
          throw new Error('Artigo não encontrado.');
        }
        const category = INITIAL_CATEGORIES.find((c) => c.id === article.category_id) || null;
        const related = INITIAL_ARTICLES.filter(
          (a) => a.id !== article.id && isArticleVisible(a, now)
        )
          .sort((a, b) => {
            const sameA = a.category_id === article.category_id ? 1 : 0;
            const sameB = b.category_id === article.category_id ? 1 : 0;
            if (sameA !== sameB) return sameB - sameA;
            return (
              new Date(b.published_at || b.created_at).getTime() -
              new Date(a.published_at || a.created_at).getTime()
            );
          })
          .slice(0, 3);
        return { article, category, related };
      }
    ),
  sendContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    fetch('/api/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => {
      if (!isJsonResponse(r)) {
        throw new Error(
          'O envio direto do formulário requer o servidor ativo. Configure um e-mail de contato ou backend para receber mensagens.'
        );
      }
      return parseResponse<{ ok: boolean; id: string }>(r);
    }),

  // Admin auth
  getAuthStatus: () =>
    fetch('/api/admin/auth/status').then((r) =>
      parseResponse<{ needsSetup: boolean; envPasscodeActive: boolean }>(r)
    ),
  setupAdmin: (payload: { name: string; email: string; password: string }) =>
    fetch('/api/admin/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ token: string; user: AdminUser }>(r)),
  loginAdmin: (payload: { email: string; password: string }) =>
    fetch('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ token: string; user: AdminUser }>(r)),
  getMe: (token: string) =>
    fetch('/api/admin/auth/me', { headers: authHeaders(token) }).then((r) =>
      parseResponse<{ user: AdminUser }>(r)
    ),
  logoutAdmin: (token: string) =>
    fetch('/api/admin/auth/logout', {
      method: 'POST',
      headers: authHeaders(token),
    }).then((r) => parseResponse<{ ok: boolean }>(r)),

  // Admin protected
  getDashboard: (token: string) =>
    fetch('/api/admin/dashboard', { headers: authHeaders(token) }).then((r) =>
      parseResponse<{ stats: DashboardStats; categories: Category[] }>(r)
    ),
  getAdminArticles: (
    token: string,
    params?: { status?: string; category?: string; search?: string }
  ) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.category) q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return fetch(`/api/admin/articles${qs ? `?${qs}` : ''}`, {
      headers: authHeaders(token),
    }).then((r) => parseResponse<{ articles: Article[]; categories: Category[] }>(r));
  },
  createArticle: (token: string, payload: Partial<Article>) =>
    fetch('/api/admin/articles', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ article: Article }>(r)),
  updateArticle: (token: string, id: string, payload: Partial<Article>) =>
    fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ article: Article }>(r)),
  deleteArticle: (token: string, id: string) =>
    fetch(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    }).then((r) => parseResponse<{ ok: boolean }>(r)),

  getAdminBooks: (token: string) =>
    fetch('/api/admin/books', { headers: authHeaders(token) }).then((r) =>
      parseResponse<{ books: Book[] }>(r)
    ),
  createBook: (token: string, payload: Partial<Book>) =>
    fetch('/api/admin/books', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ book: Book }>(r)),
  updateBook: (token: string, id: string, payload: Partial<Book>) =>
    fetch(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ book: Book }>(r)),
  deleteBook: (token: string, id: string) =>
    fetch(`/api/admin/books/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    }).then((r) => parseResponse<{ ok: boolean }>(r)),

  getAdminSettings: (token: string) =>
    fetch('/api/admin/settings', { headers: authHeaders(token) }).then((r) =>
      parseResponse<{ settings: SiteSettings }>(r)
    ),
  updateAdminSettings: (token: string, payload: Partial<SiteSettings>) =>
    fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ settings: SiteSettings }>(r)),

  getMessages: (token: string) =>
    fetch('/api/admin/messages', { headers: authHeaders(token) }).then((r) =>
      parseResponse<{ messages: ContactMessage[] }>(r)
    ),
  markMessageRead: (token: string, id: string, read: boolean) =>
    fetch(`/api/admin/messages/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ read }),
    }).then((r) => parseResponse<{ message: ContactMessage }>(r)),
  deleteMessage: (token: string, id: string) =>
    fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    }).then((r) => parseResponse<{ ok: boolean }>(r)),

  uploadImage: (token: string, dataUrl: string) =>
    fetch('/api/admin/upload', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ dataUrl }),
    }).then((r) => parseResponse<{ url: string }>(r)),
};
