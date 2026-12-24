import type {
  AdminUser,
  Article,
  Book,
  Category,
  ContactMessage,
  DashboardStats,
  SiteSettings,
} from '../../shared/types.ts';

export interface PublicSitePayload {
  settings: SiteSettings;
  categories: Category[];
  books: Book[];
  recentArticles: Article[];
}

async function parseResponse<T>(res: Response): Promise<T> {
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
  // Public
  getSite: () => fetch('/api/public/site').then((r) => parseResponse<PublicSitePayload>(r)),
  getBooks: () => fetch('/api/public/books').then((r) => parseResponse<{ books: Book[] }>(r)),
  getBook: (slug: string) =>
    fetch(`/api/public/books/${encodeURIComponent(slug)}`).then((r) =>
      parseResponse<{ book: Book; otherBooks: Book[] }>(r)
    ),
  getArticles: (params?: { categoria?: string; busca?: string }) => {
    const q = new URLSearchParams();
    if (params?.categoria) q.set('categoria', params.categoria);
    if (params?.busca) q.set('busca', params.busca);
    const qs = q.toString();
    return fetch(`/api/public/articles${qs ? `?${qs}` : ''}`).then((r) =>
      parseResponse<{ articles: Article[]; categories: Category[] }>(r)
    );
  },
  getArticle: (slug: string) =>
    fetch(`/api/public/articles/${encodeURIComponent(slug)}`).then((r) =>
      parseResponse<{ article: Article; category: Category | null; related: Article[] }>(r)
    ),
  sendContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    fetch('/api/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => parseResponse<{ ok: boolean; id: string }>(r)),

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
