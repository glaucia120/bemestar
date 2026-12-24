import { useCallback, useEffect, useState } from 'react';
import type { Article, Book, Category, SiteSettings } from '../shared/types.ts';
import { Layout } from './components/Layout.tsx';
import { api } from './lib/api.ts';
import { INITIAL_ARTICLES } from './data/articles.ts';
import { INITIAL_BOOKS } from './data/books.ts';
import { INITIAL_CATEGORIES } from './data/categories.ts';
import { INITIAL_SITE_SETTINGS } from './data/site.ts';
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

function normalizeLocation(): { pathname: string; search: string } {
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  return { pathname, search: window.location.search || '' };
}

export default function App() {
  const [loc, setLoc] = useState(normalizeLocation);
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  const [books, setBooks] = useState<Book[]>(() =>
    [...INITIAL_BOOKS]
      .filter((b) => b.status === 'published')
      .sort((a, b) => a.display_order - b.display_order)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    [...INITIAL_CATEGORIES].sort((a, b) => a.display_order - b.display_order)
  );
  const [recentArticles, setRecentArticles] = useState<Article[]>(() =>
    [...INITIAL_ARTICLES]
      .filter((a) => a.status === 'published')
      .sort(
        (a, b) =>
          new Date(b.published_at || b.created_at).getTime() -
          new Date(a.published_at || a.created_at).getTime()
      )
      .slice(0, 3)
  );

  const loadSite = useCallback(async () => {
    try {
      const data = await api.getSite();
      setSettings(data.settings);
      setBooks(data.books);
      setCategories(data.categories);
      setRecentArticles(data.recentArticles);
    } catch {
      // Initial local seed data remains visible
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
      {pageContent}
    </Layout>
  );
}
