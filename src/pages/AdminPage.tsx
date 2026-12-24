import {
  ArrowLeft,
  BookOpen,
  Eye,
  FileText,
  LogOut,
  Mail,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { sanitizeEditorialHtml } from '../../shared/sanitize.ts';
import {
  formatDatePtBr,
  slugifyPtBr,
  type AdminUser,
  type Article,
  type ArticleStatus,
  type Book,
  type BookStatus,
  type Category,
  type ContactMessage,
  type DashboardStats,
  type SiteSettings,
} from '../../shared/types.ts';
import { BookCover } from '../components/BookCover.tsx';
import { BrandLogo } from '../components/BrandLogo.tsx';
import { RichTextEditor } from '../components/RichTextEditor.tsx';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface AdminPageProps {
  onNavigate: (path: string) => void;
  onSiteDataChanged: () => void;
}

type AdminTab = 'dashboard' | 'articles' | 'books' | 'messages' | 'settings';

const STATUS_LABELS: Record<ArticleStatus, string> = {
  published: 'Publicado',
  draft: 'Rascunho',
  scheduled: 'Programado',
};

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

async function readImageFileAsDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Formato inválido. Use JPG, PNG ou WebP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

export function AdminPage({ onNavigate, onSiteDataChanged }: AdminPageProps) {
  usePageSeo({
    title: 'Painel editorial | Glaucia Freitas',
    description: 'Área restrita de administração de conteúdos.',
    path: '/admin',
    canonicalBase: 'https://glauciafreitas.vercel.app',
    noindex: true,
  });

  // Token held strictly in JS/React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    envPasscodeActive: boolean;
  }>({ loading: true, needsSetup: false, envPasscodeActive: false });

  // Auth form states
  const [authName, setAuthName] = useState('Glaucia Freitas');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Workspace states
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Article filter states
  const [artSearch, setArtSearch] = useState('');
  const [artStatusFilter, setArtStatusFilter] = useState('');
  const [artCatFilter, setArtCatFilter] = useState('');

  // Editing states
  const [editingArticle, setEditingArticle] = useState<Partial<Article> | null>(null);
  const [articleKeywordsText, setArticleKeywordsText] = useState('');
  const [articlePreview, setArticlePreview] = useState(false);
  const [confirmDeleteArticleId, setConfirmDeleteArticleId] = useState<string | null>(null);

  const [editingBook, setEditingBook] = useState<Partial<Book> | null>(null);
  const [bookThemesText, setBookThemesText] = useState('');
  const [bookAudienceText, setBookAudienceText] = useState('');
  const [bookBenefitsText, setBookBenefitsText] = useState('');
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    api
      .getAuthStatus()
      .then((res) => {
        setAuthStatus({
          loading: false,
          needsSetup: res.needsSetup,
          envPasscodeActive: res.envPasscodeActive,
        });
      })
      .catch(() => {
        setAuthStatus({ loading: false, needsSetup: false, envPasscodeActive: false });
      });
  }, []);

  const loadAllAdminData = useCallback(
    async (activeToken: string) => {
      try {
        const [dash, arts, bks, sets, msgs] = await Promise.all([
          api.getDashboard(activeToken),
          api.getAdminArticles(activeToken),
          api.getAdminBooks(activeToken),
          api.getAdminSettings(activeToken),
          api.getMessages(activeToken),
        ]);
        setStats(dash.stats);
        setCategories(dash.categories);
        setArticles(arts.articles);
        setBooks(bks.books);
        setSiteSettings(sets.settings);
        setMessages(msgs.messages);
      } catch (err) {
        showToast('err', err instanceof Error ? err.message : 'Erro ao carregar dados.');
      }
    },
    [showToast]
  );

  const refreshArticles = useCallback(
    async (activeToken: string) => {
      const res = await api.getAdminArticles(activeToken, {
        status: artStatusFilter || undefined,
        category: artCatFilter || undefined,
        search: artSearch.trim() || undefined,
      });
      setArticles(res.articles);
    },
    [artStatusFilter, artCatFilter, artSearch]
  );

  useEffect(() => {
    if (token && tab === 'articles') {
      void refreshArticles(token);
    }
  }, [token, tab, artStatusFilter, artCatFilter, refreshArticles]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = authStatus.needsSetup
        ? await api.setupAdmin({
            name: authName,
            email: authEmail,
            password: authPassword,
          })
        : await api.loginAdmin({
            email: authEmail,
            password: authPassword,
          });
      setToken(res.token);
      setUser(res.user);
      setAuthStatus((prev) => ({ ...prev, needsSetup: false }));
      setAuthPassword('');
      await loadAllAdminData(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await api.logoutAdmin(token).catch(() => {});
    }
    setToken(null);
    setUser(null);
    setEditingArticle(null);
    setEditingBook(null);
  };

  const handleUpload = async (file: File, onUploaded: (url: string) => void) => {
    if (!token) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const res = await api.uploadImage(token, dataUrl);
      onUploaded(res.url);
      showToast('ok', 'Imagem enviada com sucesso.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro no envio da imagem.');
    }
  };

  const openNewArticle = () => {
    setArticlePreview(false);
    setEditingArticle({
      title: '',
      subtitle: '',
      slug: '',
      excerpt: '',
      content: '<p></p>',
      featured_image_url: '',
      category_id: categories[0]?.id || '',
      author_name: 'Glaucia Freitas',
      published_at: null,
      status: 'draft',
      seo_title: '',
      seo_description: '',
      keywords: [],
    });
    setArticleKeywordsText('');
  };

  const openEditArticle = (article: Article) => {
    setArticlePreview(false);
    setEditingArticle({ ...article });
    setArticleKeywordsText(article.keywords.join(', '));
  };

  const saveArticle = async (forcedStatus?: ArticleStatus) => {
    if (!token || !editingArticle) return;
    const status = forcedStatus || (editingArticle.status as ArticleStatus) || 'draft';
    const payload: Partial<Article> = {
      ...editingArticle,
      status,
      slug: editingArticle.slug?.trim() || slugifyPtBr(editingArticle.title || ''),
      keywords: articleKeywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    };
    if (status === 'published' && !payload.published_at) {
      payload.published_at = new Date().toISOString();
    }

    setSaving(true);
    try {
      if (editingArticle.id) {
        await api.updateArticle(token, editingArticle.id, payload);
        showToast('ok', 'Artigo atualizado.');
      } else {
        await api.createArticle(token, payload);
        showToast('ok', 'Artigo criado.');
      }
      setEditingArticle(null);
      await loadAllAdminData(token);
      onSiteDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao salvar artigo.');
    } finally {
      setSaving(false);
    }
  };

  const deleteArticle = async (id: string) => {
    if (!token) return;
    try {
      await api.deleteArticle(token, id);
      setConfirmDeleteArticleId(null);
      showToast('ok', 'Artigo excluído.');
      await loadAllAdminData(token);
      onSiteDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao excluir.');
    }
  };

  const openNewBook = () => {
    setEditingBook({
      title: '',
      subtitle: '',
      slug: '',
      category: 'Desenvolvimento pessoal',
      short_description: '',
      commercial_description: '',
      content_presentation: '',
      themes: [],
      target_audience: [],
      reading_benefits: [],
      cover_url: '',
      cover_theme: 'forest',
      amazon_url: '',
      google_play_url: '',
      display_order: books.length + 1,
      status: 'published',
    });
    setBookThemesText('');
    setBookAudienceText('');
    setBookBenefitsText('');
  };

  const openEditBook = (book: Book) => {
    setEditingBook({ ...book });
    setBookThemesText(book.themes.join('\n'));
    setBookAudienceText(book.target_audience.join('\n'));
    setBookBenefitsText(book.reading_benefits.join('\n'));
  };

  const saveBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingBook) return;
    const payload: Partial<Book> = {
      ...editingBook,
      slug: editingBook.slug?.trim() || slugifyPtBr(editingBook.title || ''),
      themes: bookThemesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      target_audience: bookAudienceText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      reading_benefits: bookBenefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (editingBook.id) {
        await api.updateBook(token, editingBook.id, payload);
        showToast('ok', 'Livro atualizado.');
      } else {
        await api.createBook(token, payload);
        showToast('ok', 'Livro adicionado.');
      }
      setEditingBook(null);
      await loadAllAdminData(token);
      onSiteDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao salvar livro.');
    } finally {
      setSaving(false);
    }
  };

  const deleteBook = async (id: string) => {
    if (!token) return;
    try {
      await api.deleteBook(token, id);
      setConfirmDeleteBookId(null);
      showToast('ok', 'Livro excluído.');
      await loadAllAdminData(token);
      onSiteDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao excluir livro.');
    }
  };

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !siteSettings) return;
    setSaving(true);
    try {
      const res = await api.updateAdminSettings(token, siteSettings);
      setSiteSettings(res.settings);
      showToast('ok', 'Configurações salvas.');
      onSiteDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  // Unauthenticated gate
  if (!token || !user) {
    return (
      <div className="min-h-screen bg-[#FFF9EF] flex flex-col items-center justify-center px-5 py-16">
        <div className="w-full max-w-md bg-white border border-[#E0CCE3]/70 rounded-[6px] p-8 sm:p-10">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <p className="mt-3 text-center text-xs text-[#5E5C63]">
            {authStatus.needsSetup
              ? 'Configuração inicial do painel editorial'
              : 'Acesso restrito ao painel editorial'}
          </p>

          {authStatus.loading ? (
            <p className="mt-8 text-center text-sm text-[#5E5C63]">Verificando acesso...</p>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-8 space-y-4">
              {authStatus.needsSetup && (
                <p className="text-xs leading-relaxed text-[#303033] bg-[#FFF9EF] p-3.5 rounded-[4px] border border-[#E0CCE3]/60">
                  Defina o e-mail e a senha do administrador principal. Após este primeiro
                  cadastro, o formulário será bloqueado automaticamente.
                </p>
              )}

              {authStatus.needsSetup && (
                <div>
                  <label htmlFor="adm-name" className="block text-sm font-medium mb-1">
                    Nome
                  </label>
                  <input
                    id="adm-name"
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2.5 text-sm focus:border-[#54205F] focus:outline-none"
                  />
                </div>
              )}

              {!authStatus.envPasscodeActive && (
                <div>
                  <label htmlFor="adm-email" className="block text-sm font-medium mb-1">
                    E-mail
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2.5 text-sm focus:border-[#54205F] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="adm-pass" className="block text-sm font-medium mb-1">
                  {authStatus.envPasscodeActive ? 'Senha administrativa' : 'Senha'}
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  minLength={authStatus.needsSetup ? 8 : 1}
                  autoComplete={authStatus.needsSetup ? 'new-password' : 'current-password'}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2.5 text-sm focus:border-[#54205F] focus:outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="text-sm text-[#6E1D45]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full rounded-[4px] bg-[#54205F] px-5 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] disabled:opacity-60 transition-colors"
              >
                {authSubmitting
                  ? 'Aguarde...'
                  : authStatus.needsSetup
                    ? 'Criar acesso administrativo'
                    : 'Entrar no painel'}
              </button>
            </form>
          )}

          <div className="mt-7 pt-5 border-t border-[#F0E2F1] text-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="text-xs text-[#5E5C63] hover:text-[#54205F]"
            >
              Voltar para o site público
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9EF] text-[#303033] flex flex-col">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-[#3B1543] text-[#FFF9EF] border-b-2 border-[#78A928]">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <span className="font-serif text-lg font-medium whitespace-nowrap shrink-0">
              Painel editorial
            </span>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#F0E2F1] hover:text-[#FFFFFF] whitespace-nowrap shrink-0"
            >
              Ver site
            </a>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-[#F0E2F1]">{user.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#FFF9EF]/30 px-3 py-1.5 text-xs font-medium hover:bg-[#FFF9EF]/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-[4px] px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'ok'
              ? 'bg-[#54205F] text-[#FFFFFF]'
              : 'bg-[#6E1D45] text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 py-8 flex-1">
        {/* Navigation tabs */}
        <nav aria-label="Seções do painel" className="flex flex-wrap gap-2 pb-6 border-b border-[#E0CCE3]/70 mb-8">
          {(
            [
              { id: 'dashboard', label: 'Resumo', icon: BookOpen },
              { id: 'articles', label: 'Artigos', icon: FileText },
              { id: 'books', label: 'Livros', icon: BookOpen },
              {
                id: 'messages',
                label: stats && stats.unreadMessages > 0 ? `Mensagens (${stats.unreadMessages})` : 'Mensagens',
                icon: Mail,
              },
              { id: 'settings', label: 'Configurações', icon: Settings },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setEditingArticle(null);
                setEditingBook(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm rounded-[4px] transition-colors whitespace-nowrap shrink-0 ${
                tab === id
                  ? 'bg-[#54205F] text-[#FFFFFF] font-medium'
                  : 'bg-white border border-[#E0CCE3]/65 text-[#303033] hover:bg-[#F0E2F1]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && stats && (
          <div className="space-y-8">
            <div>
              <h1 className="font-serif text-3xl font-medium text-[#54205F]">
                Visão geral
              </h1>
              <p className="mt-1 text-sm text-[#5E5C63]">
                Gerencie livros, artigos, links comerciais e informações institucionais.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total de livros', value: stats.totalBooks },
                { label: 'Total de artigos', value: stats.totalArticles },
                { label: 'Publicados', value: stats.publishedArticles },
                { label: 'Rascunhos', value: stats.draftArticles },
                { label: 'Programados', value: stats.scheduledArticles },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5"
                >
                  <p className="text-xs text-[#5E5C63]">{card.label}</p>
                  <p className="mt-2 font-serif text-3xl font-medium text-[#54205F] tabular-nums">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setTab('articles');
                  openNewArticle();
                }}
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#54205F] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A]"
              >
                <Plus className="w-4 h-4" />
                Novo artigo
              </button>
              <button
                type="button"
                onClick={() => setTab('books')}
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#78A928] px-5 py-2.5 text-sm font-medium text-[#557A19] bg-white hover:bg-[#78A928] hover:text-white transition-colors"
              >
                Editar links de compra dos livros
              </button>
            </div>
          </div>
        )}

        {/* ARTICLES TAB */}
        {tab === 'articles' && !editingArticle && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-serif text-3xl font-medium text-[#54205F]">Artigos</h1>
              <button
                type="button"
                onClick={openNewArticle}
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#54205F] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A]"
              >
                <Plus className="w-4 h-4" />
                Novo artigo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white border border-[#E0CCE3]/65 rounded-[6px] p-4">
              <div className="md:col-span-5 flex items-center border border-[#E0CCE3] rounded-[4px] px-3">
                <Search className="w-4 h-4 text-[#5E5C63] shrink-0" />
                <input
                  type="search"
                  value={artSearch}
                  onChange={(e) => setArtSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && token) void refreshArticles(token);
                  }}
                  placeholder="Buscar por título ou slug..."
                  className="w-full px-2.5 py-2 text-sm focus:outline-none"
                />
              </div>
              <select
                value={artStatusFilter}
                onChange={(e) => setArtStatusFilter(e.target.value)}
                aria-label="Filtrar por status"
                className="md:col-span-3 rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm bg-white"
              >
                <option value="">Todos os status</option>
                <option value="published">Publicados</option>
                <option value="draft">Rascunhos</option>
                <option value="scheduled">Programados</option>
              </select>
              <select
                value={artCatFilter}
                onChange={(e) => setArtCatFilter(e.target.value)}
                aria-label="Filtrar por categoria"
                className="md:col-span-4 rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm bg-white"
              >
                <option value="">Todas as categorias</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E0CCE3]/65 bg-[#FFF9EF]/60 text-xs text-[#5E5C63]">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Título</th>
                    <th className="py-3.5 px-4 font-medium">Categoria</th>
                    <th className="py-3.5 px-4 font-medium">Status</th>
                    <th className="py-3.5 px-4 font-medium">Data</th>
                    <th className="py-3.5 px-5 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E2F1]">
                  {articles.map((art) => (
                    <tr key={art.id} className="hover:bg-[#FFF9EF]/40">
                      <td className="py-4 px-5">
                        <p className="font-medium text-[#54205F]">{art.title}</p>
                        <p className="text-xs text-[#5E5C63] mt-0.5">/artigos/{art.slug}</p>
                      </td>
                      <td className="py-4 px-4 text-[#303033]">
                        {categories.find((c) => c.id === art.category_id)?.name || '—'}
                      </td>
                      <td className="py-4 px-4 text-[#303033]">
                        {STATUS_LABELS[art.status]}
                      </td>
                      <td className="py-4 px-4 text-[#5E5C63] tabular-nums whitespace-nowrap">
                        {formatDatePtBr(art.published_at || art.updated_at)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {confirmDeleteArticleId === art.id ? (
                          <span className="inline-flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => void deleteArticle(art.id)}
                              className="text-[#6E1D45] font-medium hover:underline"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteArticleId(null)}
                              className="text-[#5E5C63] hover:underline"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => openEditArticle(art)}
                              className="text-sm font-medium text-[#54205F] hover:underline"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              aria-label={`Excluir ${art.title}`}
                              onClick={() => setConfirmDeleteArticleId(art.id)}
                              className="text-[#5E5C63] hover:text-[#6E1D45]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {articles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#5E5C63]">
                        Nenhum artigo encontrado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ARTICLE EDITOR */}
        {tab === 'articles' && editingArticle && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="inline-flex items-center gap-2 text-sm text-[#303033] hover:text-[#54205F]"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar para artigos
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setArticlePreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E0CCE3] bg-white px-4 py-2 text-sm text-[#303033] hover:bg-[#F0E2F1]"
                >
                  <Eye className="w-4 h-4" />
                  {articlePreview ? 'Voltar ao editor' : 'Pré-visualizar'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveArticle('draft')}
                  className="rounded-[4px] border border-[#78A928] bg-white px-4 py-2 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-white transition-colors"
                >
                  Salvar rascunho
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void saveArticle(
                      editingArticle.status === 'scheduled' ? 'scheduled' : 'published'
                    )
                  }
                  className="rounded-[4px] bg-[#54205F] px-5 py-2 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] disabled:opacity-60"
                >
                  {editingArticle.status === 'scheduled'
                    ? 'Salvar agendamento'
                    : 'Publicar artigo'}
                </button>
              </div>
            </div>

            {articlePreview ? (
              <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-8 sm:p-12 max-w-3xl mx-auto">
                <p className="text-xs text-[#5E5C63]">Pré-visualização</p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#54205F]">
                  {editingArticle.title || 'Sem título'}
                </h2>
                {editingArticle.subtitle && (
                  <p className="mt-3 font-serif italic text-xl text-[#5E5C63]">
                    {editingArticle.subtitle}
                  </p>
                )}
                {editingArticle.featured_image_url && (
                  <img
                    src={editingArticle.featured_image_url}
                    alt={editingArticle.title || ''}
                    className="mt-8 w-full rounded-[6px] aspect-[16/10] object-cover"
                  />
                )}
                <div
                  className="editorial-prose mt-8"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeEditorialHtml(editingArticle.content || ''),
                  }}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                <div className="lg:col-span-8 space-y-5">
                  <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Título</label>
                      <input
                        type="text"
                        required
                        value={editingArticle.title || ''}
                        onChange={(e) => {
                          const title = e.target.value;
                          setEditingArticle((prev) => ({
                            ...prev,
                            title,
                            slug: prev?.id ? prev.slug : slugifyPtBr(title),
                          }));
                        }}
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-4 py-2.5 text-base font-serif focus:border-[#54205F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Subtítulo (opcional)
                      </label>
                      <input
                        type="text"
                        value={editingArticle.subtitle || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({ ...prev, subtitle: e.target.value }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-4 py-2 text-sm focus:border-[#54205F] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Resumo</label>
                      <textarea
                        rows={2}
                        value={editingArticle.excerpt || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({ ...prev, excerpt: e.target.value }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-4 py-2 text-sm focus:border-[#54205F] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Conteúdo</label>
                    <RichTextEditor
                      token={token}
                      value={editingArticle.content || ''}
                      onChange={(html) =>
                        setEditingArticle((prev) => ({ ...prev, content: html }))
                      }
                    />
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-5">
                  <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5 space-y-4">
                    <h2 className="font-serif text-lg font-medium">Publicação</h2>
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Status
                      </label>
                      <select
                        value={editingArticle.status || 'draft'}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({
                            ...prev,
                            status: e.target.value as ArticleStatus,
                          }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm bg-white"
                      >
                        <option value="draft">Rascunho</option>
                        <option value="published">Publicado</option>
                        <option value="scheduled">Programado</option>
                      </select>
                    </div>
                    {editingArticle.status === 'scheduled' && (
                      <div>
                        <label className="block text-xs font-medium text-[#303033] mb-1">
                          Data e hora de publicação
                        </label>
                        <input
                          type="datetime-local"
                          value={toDatetimeLocal(editingArticle.published_at || null)}
                          onChange={(e) =>
                            setEditingArticle((prev) => ({
                              ...prev,
                              published_at: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : null,
                            }))
                          }
                          className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Categoria
                      </label>
                      <select
                        value={editingArticle.category_id || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({
                            ...prev,
                            category_id: e.target.value,
                          }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm bg-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Slug (URL)
                      </label>
                      <input
                        type="text"
                        value={editingArticle.slug || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({ ...prev, slug: e.target.value }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5 space-y-3">
                    <h2 className="font-serif text-lg font-medium">Imagem de destaque</h2>
                    {editingArticle.featured_image_url && (
                      <img
                        src={editingArticle.featured_image_url}
                        alt=""
                        className="w-full aspect-[4/3] object-cover rounded-[4px]"
                      />
                    )}
                    <input
                      type="text"
                      value={editingArticle.featured_image_url || ''}
                      onChange={(e) =>
                        setEditingArticle((prev) => ({
                          ...prev,
                          featured_image_url: e.target.value,
                        }))
                      }
                      placeholder="/uploads/... ou https://..."
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                    <label className="inline-flex items-center gap-2 cursor-pointer rounded-[4px] border border-[#78A928] px-3 py-2 text-xs font-medium text-[#557A19] hover:bg-[#78A928] hover:text-white transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      Enviar imagem (máx. 5 MB)
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUpload(file, (url) =>
                              setEditingArticle((prev) => ({
                                ...prev,
                                featured_image_url: url,
                              }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5 space-y-3">
                    <h2 className="font-serif text-lg font-medium">SEO</h2>
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Título SEO
                      </label>
                      <input
                        type="text"
                        value={editingArticle.seo_title || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({ ...prev, seo_title: e.target.value }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Descrição SEO
                      </label>
                      <textarea
                        rows={3}
                        value={editingArticle.seo_description || ''}
                        onChange={(e) =>
                          setEditingArticle((prev) => ({
                            ...prev,
                            seo_description: e.target.value,
                          }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#303033] mb-1">
                        Palavras-chave (separadas por vírgula)
                      </label>
                      <input
                        type="text"
                        value={articleKeywordsText}
                        onChange={(e) => setArticleKeywordsText(e.target.value)}
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BOOKS TAB */}
        {tab === 'books' && !editingBook && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-medium text-[#54205F]">Livros</h1>
                <p className="mt-1 text-sm text-[#5E5C63]">
                  Edite capas, descrições e configure os links da Amazon e Google Play Livros.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewBook}
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#54205F] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A]"
              >
                <Plus className="w-4 h-4" />
                Adicionar livro
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5 flex flex-col"
                >
                  <div className="max-w-[180px] mx-auto w-full">
                    <BookCover book={book} size="small" />
                  </div>
                  <div className="mt-5 flex-1">
                    <p className="text-xs text-[#5E5C63]">
                      {book.status === 'published' ? 'Publicado' : 'Rascunho'} · Ordem{' '}
                      <span className="tabular-nums">{book.display_order}</span>
                    </p>
                    <h2 className="mt-1 font-serif text-lg font-medium text-[#54205F]">
                      {book.title}
                    </h2>
                    <p className="mt-2 text-xs text-[#303033]">
                      Amazon: {book.amazon_url ? 'Configurado' : 'Vazio'} · Google Play:{' '}
                      {book.google_play_url ? 'Configurado' : 'Vazio'}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#F0E2F1] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openEditBook(book)}
                      className="text-sm font-medium text-[#54205F] hover:underline"
                    >
                      Editar livro
                    </button>
                    {confirmDeleteBookId === book.id ? (
                      <span className="inline-flex gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => void deleteBook(book.id)}
                          className="text-[#6E1D45] font-medium"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBookId(null)}
                          className="text-[#5E5C63]"
                        >
                          Cancelar
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Excluir ${book.title}`}
                        onClick={() => setConfirmDeleteBookId(book.id)}
                        className="text-[#5E5C63] hover:text-[#6E1D45]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOOK EDITOR */}
        {tab === 'books' && editingBook && (
          <form onSubmit={saveBook} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="inline-flex items-center gap-2 text-sm text-[#303033] hover:text-[#54205F]"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar para livros
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-[4px] bg-[#54205F] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar livro'}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              <div className="lg:col-span-8 bg-white border border-[#E0CCE3]/65 rounded-[6px] p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Título</label>
                    <input
                      type="text"
                      required
                      value={editingBook.title || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({
                          ...p,
                          title: e.target.value,
                          slug: p?.id ? p.slug : slugifyPtBr(e.target.value),
                        }))
                      }
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Categoria temática</label>
                    <input
                      type="text"
                      value={editingBook.category || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({ ...p, category: e.target.value }))
                      }
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Subtítulo</label>
                  <input
                    type="text"
                    value={editingBook.subtitle || ''}
                    onChange={(e) =>
                      setEditingBook((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Descrição curta (exibida nos cards)
                  </label>
                  <textarea
                    rows={2}
                    value={editingBook.short_description || ''}
                    onChange={(e) =>
                      setEditingBook((p) => ({ ...p, short_description: e.target.value }))
                    }
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Descrição comercial</label>
                  <textarea
                    rows={3}
                    value={editingBook.commercial_description || ''}
                    onChange={(e) =>
                      setEditingBook((p) => ({
                        ...p,
                        commercial_description: e.target.value,
                      }))
                    }
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Apresentação do conteúdo
                  </label>
                  <textarea
                    rows={4}
                    value={editingBook.content_presentation || ''}
                    onChange={(e) =>
                      setEditingBook((p) => ({
                        ...p,
                        content_presentation: e.target.value,
                      }))
                    }
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F0E2F1]">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      URL de compra — Amazon
                    </label>
                    <input
                      type="url"
                      value={editingBook.amazon_url || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({ ...p, amazon_url: e.target.value }))
                      }
                      placeholder="https://www.amazon.com.br/..."
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                    />
                    <p className="mt-1 text-xs text-[#5E5C63]">
                      Se vazio, o botão fica oculto no site.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      URL de compra — Google Play Livros
                    </label>
                    <input
                      type="url"
                      value={editingBook.google_play_url || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({ ...p, google_play_url: e.target.value }))
                      }
                      placeholder="https://play.google.com/store/books/..."
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                    />
                    <p className="mt-1 text-xs text-[#5E5C63]">
                      Se vazio, o botão fica oculto no site.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F0E2F1]">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Temas (1 por linha)
                    </label>
                    <textarea
                      rows={5}
                      value={bookThemesText}
                      onChange={(e) => setBookThemesText(e.target.value)}
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Para quem é (1 por linha)
                    </label>
                    <textarea
                      rows={5}
                      value={bookAudienceText}
                      onChange={(e) => setBookAudienceText(e.target.value)}
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Benefícios da leitura (1 por linha)
                    </label>
                    <textarea
                      rows={5}
                      value={bookBenefitsText}
                      onChange={(e) => setBookBenefitsText(e.target.value)}
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-5">
                <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-5 space-y-4">
                  <h2 className="font-serif text-lg font-medium">Capa e publicação</h2>
                  <div className="max-w-[200px] mx-auto">
                    <BookCover
                      book={{
                        title: editingBook.title || 'Título do livro',
                        subtitle: editingBook.subtitle || '',
                        category: editingBook.category || '',
                        cover_url: editingBook.cover_url || '',
                        cover_theme: editingBook.cover_theme || 'forest',
                      }}
                      size="small"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Caminho ou URL da capa
                    </label>
                    <input
                      type="text"
                      value={editingBook.cover_url || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({ ...p, cover_url: e.target.value }))
                      }
                      placeholder="/images/books/nome-do-livro.jpg"
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer rounded-[4px] border border-[#78A928] px-3 py-2 text-xs font-medium text-[#557A19] hover:bg-[#78A928] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    Enviar capa oficial
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleUpload(file, (url) =>
                            setEditingBook((p) => ({ ...p, cover_url: url }))
                          );
                        }
                      }}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-xs font-medium mb-1">Status</label>
                      <select
                        value={editingBook.status || 'published'}
                        onChange={(e) =>
                          setEditingBook((p) => ({
                            ...p,
                            status: e.target.value as BookStatus,
                          }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-2.5 py-2 text-xs bg-white"
                      >
                        <option value="published">Publicado</option>
                        <option value="draft">Rascunho</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Ordem</label>
                      <input
                        type="number"
                        min={1}
                        value={editingBook.display_order || 1}
                        onChange={(e) =>
                          setEditingBook((p) => ({
                            ...p,
                            display_order: Number(e.target.value) || 1,
                          }))
                        }
                        className="w-full rounded-[4px] border border-[#E0CCE3] px-2.5 py-2 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Slug (URL)</label>
                    <input
                      type="text"
                      value={editingBook.slug || ''}
                      onChange={(e) =>
                        setEditingBook((p) => ({ ...p, slug: e.target.value }))
                      }
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Cor editorial (quando sem arquivo de capa)
                    </label>
                    <select
                      value={editingBook.cover_theme || 'forest'}
                      onChange={(e) =>
                        setEditingBook((p) => ({
                          ...p,
                          cover_theme: e.target.value as Book['cover_theme'],
                        }))
                      }
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-2.5 py-2 text-xs bg-white"
                    >
                      <option value="forest">Morado profundo</option>
                      <option value="navy">Morado escuro</option>
                      <option value="sage">Verde natureza</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* MESSAGES TAB */}
        {tab === 'messages' && (
          <div className="space-y-6">
            <h1 className="font-serif text-3xl font-medium text-[#54205F]">
              Mensagens recebidas
            </h1>
            {messages.length === 0 ? (
              <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-10 text-center text-sm text-[#5E5C63]">
                Nenhuma mensagem recebida pelo formulário de contato ainda.
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`bg-white border rounded-[6px] p-6 ${
                      msg.read ? 'border-[#E0CCE3]/55' : 'border-[#54205F]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#5E5C63]">
                          {msg.read ? 'Lida' : 'Nova mensagem'} ·{' '}
                          {formatDatePtBr(msg.created_at)}
                        </p>
                        <h2 className="mt-1 font-serif text-xl font-medium text-[#54205F]">
                          {msg.subject}
                        </h2>
                        <p className="text-sm text-[#303033]">
                          {msg.name} · {msg.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.markMessageRead(token, msg.id, !msg.read);
                            await loadAllAdminData(token);
                          }}
                          className="font-medium text-[#54205F] hover:underline"
                        >
                          {msg.read ? 'Marcar como não lida' : 'Marcar como lida'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteMessage(token, msg.id);
                            await loadAllAdminData(token);
                          }}
                          className="text-[#6E1D45] hover:underline"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-[#303033] whitespace-pre-line">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && siteSettings && (
          <form onSubmit={saveSettings} className="max-w-3xl space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-serif text-3xl font-medium text-[#54205F]">
                Configurações do site
              </h1>
              <button
                type="submit"
                disabled={saving}
                className="rounded-[4px] bg-[#54205F] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar configurações'}
              </button>
            </div>

            <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium">Identidade e contato</h2>
              <div>
                <label className="block text-sm font-medium mb-1">Slogan principal</label>
                <input
                  type="text"
                  value={siteSettings.slogan}
                  onChange={(e) =>
                    setSiteSettings((s) => (s ? { ...s, slogan: e.target.value } : s))
                  }
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Descrição institucional
                </label>
                <textarea
                  rows={3}
                  value={siteSettings.institutional_description}
                  onChange={(e) =>
                    setSiteSettings((s) =>
                      s ? { ...s, institutional_description: e.target.value } : s
                    )
                  }
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">E-mail de contato</label>
                  <input
                    type="email"
                    value={siteSettings.contact_email}
                    onChange={(e) =>
                      setSiteSettings((s) =>
                        s ? { ...s, contact_email: e.target.value } : s
                      )
                    }
                    placeholder="contato@seudominio.com.br"
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">URL canônica</label>
                  <input
                    type="url"
                    value={siteSettings.canonical_url}
                    onChange={(e) =>
                      setSiteSettings((s) =>
                        s ? { ...s, canonical_url: e.target.value } : s
                      )
                    }
                    className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fotografia da autora</label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={siteSettings.author_photo_url}
                    onChange={(e) =>
                      setSiteSettings((s) =>
                        s ? { ...s, author_photo_url: e.target.value } : s
                      )
                    }
                    className="flex-1 min-w-[220px] rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-2 cursor-pointer rounded-[4px] border border-[#78A928] px-3.5 py-2 text-xs font-medium text-[#557A19] hover:bg-[#78A928] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    Enviar foto
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleUpload(file, (url) =>
                            setSiteSettings((s) =>
                              s ? { ...s, author_photo_url: url } : s
                            )
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium">Redes sociais</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    { key: 'social_instagram', label: 'Instagram' },
                    { key: 'social_facebook', label: 'Facebook' },
                    { key: 'social_youtube', label: 'YouTube' },
                    { key: 'social_linkedin', label: 'LinkedIn' },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium mb-1">{label}</label>
                    <input
                      type="url"
                      value={siteSettings[key]}
                      onChange={(e) =>
                        setSiteSettings((s) => (s ? { ...s, [key]: e.target.value } : s))
                      }
                      placeholder="https://..."
                      className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E0CCE3]/65 rounded-[6px] p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium">SEO padrão</h2>
              <div>
                <label className="block text-sm font-medium mb-1">Título padrão</label>
                <input
                  type="text"
                  value={siteSettings.seo_default_title}
                  onChange={(e) =>
                    setSiteSettings((s) =>
                      s ? { ...s, seo_default_title: e.target.value } : s
                    )
                  }
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descrição padrão</label>
                <textarea
                  rows={2}
                  value={siteSettings.seo_default_description}
                  onChange={(e) =>
                    setSiteSettings((s) =>
                      s ? { ...s, seo_default_description: e.target.value } : s
                    )
                  }
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Imagem padrão de compartilhamento (Open Graph)
                </label>
                <input
                  type="text"
                  value={siteSettings.default_og_image_url}
                  onChange={(e) =>
                    setSiteSettings((s) =>
                      s ? { ...s, default_og_image_url: e.target.value } : s
                    )
                  }
                  className="w-full rounded-[4px] border border-[#E0CCE3] px-3.5 py-2 text-xs"
                />
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
