import { useCallback, useEffect, useState } from 'react';
import type { Article, Book, Category, SiteSettings } from '../shared/types.ts';
import { Layout } from './components/Layout.tsx';
import { api } from './lib/api.ts';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { ArticleDetailPage } from './pages/ArticleDetailPage.tsx';
import { ArticlesPage } from './pages/ArticlesPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { BooksPage } from './pages/BooksPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { CategoryDetailPage } from './pages/CategoryDetailPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage, PrivacyPage, TermsPage } from './pages/LegalPages.tsx';

const FALLBACK_SETTINGS: SiteSettings = {
  brand_name: 'Glaucia Freitas — Autora',
  slogan: 'Cuidar de si é o começo de uma vida melhor.',
  institutional_description:
    'Glaucia Freitas é autora de livros voltados ao desenvolvimento pessoal, ao bem-estar e à qualidade de vida.',
  contact_email: '',
  canonical_url: 'https://glauciafreitas.vercel.app',
  author_photo_url: '',
  social_instagram: '',
  social_facebook: '',
  social_youtube: '',
  social_linkedin: '',
  seo_default_title: 'Glaucia Freitas — Autora | Bem-Estar e Desenvolvimento Pessoal',
  seo_default_description:
    'Cuidar de si é o começo de uma vida melhor. Conheça os livros e artigos de Glaucia Freitas sobre bem-estar, equilíbrio emocional e autoconhecimento.',
  default_og_image_url: '/src/assets/images/hero_mountains_nature_1798147553005.jpg',
  updated_at: '',
};

function normalizeLocation(): { pathname: string; search: string } {
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  return { pathname, search: window.location.search || '' };
}

export default function App() {
  const [loc, setLoc] = useState(normalizeLocation);
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentArticles, setRecentArticles] = useState<Article[]>([]);
  const [bootError, setBootError] = useState(false);

  const loadSite = useCallback(async () => {
    try {
      const data = await api.getSite();
      setSettings(data.settings);
      setBooks(data.books);
      setCategories(data.categories);
      setRecentArticles(data.recentArticles);
      setBootError(false);
    } catch {
      setBootError(true);
    }
  }, []);

  useEffect(() => {
    void loadSite();
  }, [loadSite]);

  useEffect(() => {
    const onPop = () => {
      setLoc(normalizeLocation());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to.startsWith('http://') || to.startsWith('https://')) {
      return;
    }
    window.history.pushState({}, '', to);
    setLoc(normalizeLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const { pathname, search } = loc;

  // Protected admin shell renders without public header/footer
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminPage onNavigate={navigate} onSiteDataChanged={() => void loadSite()} />;
  }

  let pageContent: React.ReactNode;
  if (pathname === '/') {
    pageContent = (
      <HomePage
        settings={settings}
        books={books}
        categories={categories}
        recentArticles={recentArticles}
        onNavigate={navigate}
      />
    );
  } else if (pathname === '/livros') {
    pageContent = <BooksPage settings={settings} books={books} onNavigate={navigate} />;
  } else if (pathname.startsWith('/livros/')) {
    const slug = decodeURIComponent(pathname.slice('/livros/'.length));
    pageContent = <BookDetailPage slug={slug} settings={settings} onNavigate={navigate} />;
  } else if (pathname === '/categorias') {
    pageContent = (
      <CategoriesPage
        settings={settings}
        categories={categories}
        articles={recentArticles}
        onNavigate={navigate}
      />
    );
  } else if (pathname.startsWith('/categorias/')) {
    const slug = decodeURIComponent(pathname.slice('/categorias/'.length));
    pageContent = (
      <CategoryDetailPage
        slug={slug}
        settings={settings}
        categories={categories}
        books={books}
        onNavigate={navigate}
      />
    );
  } else if (pathname === '/sobre-glaucia-freitas') {
    pageContent = <AboutPage settings={settings} onNavigate={navigate} />;
  } else if (pathname === '/artigos') {
    const params = new URLSearchParams(search);
    pageContent = (
      <ArticlesPage
        settings={settings}
        initialCategorySlug={params.get('categoria') || ''}
        onNavigate={navigate}
      />
    );
  } else if (pathname.startsWith('/artigos/')) {
    const slug = decodeURIComponent(pathname.slice('/artigos/'.length));
    pageContent = (
      <ArticleDetailPage slug={slug} settings={settings} onNavigate={navigate} />
    );
  } else if (pathname === '/contato') {
    pageContent = <ContactPage settings={settings} onNavigate={navigate} />;
  } else if (pathname === '/politica-de-privacidade') {
    pageContent = <PrivacyPage settings={settings} onNavigate={navigate} />;
  } else if (pathname === '/termos-de-uso') {
    pageContent = <TermsPage settings={settings} onNavigate={navigate} />;
  } else {
    pageContent = <NotFoundPage settings={settings} onNavigate={navigate} />;
  }

  return (
    <Layout
      currentPath={pathname}
      onNavigate={navigate}
      settings={settings}
      books={books}
    >
      {bootError && (
        <div
          role="alert"
          className="bg-[#EBE4D6] border-b border-[#D8C6A5] px-5 py-3 text-center text-sm text-[#1F2D26]"
        >
          Não foi possível carregar os dados mais recentes. Tente recarregar a página.
        </div>
      )}
      {pageContent}
    </Layout>
  );
}
