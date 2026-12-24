import { Menu, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Book, SiteSettings } from '../../shared/types.ts';
import { isSafeExternalUrl } from '../../shared/types.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  settings: SiteSettings;
  books: Book[];
  children: ReactNode;
}

const NAV_LINKS = [
  { label: 'Início', path: '/' },
  { label: 'Livros', path: '/livros' },
  { label: 'Sobre a autora', path: '/sobre-glaucia-freitas' },
  { label: 'Artigos', path: '/artigos' },
  { label: 'Contato', path: '/contato' },
];

export function Layout({
  currentPath,
  onNavigate,
  settings,
  books,
  children,
}: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
    setMenuOpen(false);
  };

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  const socialItems = [
    { label: 'Instagram', url: settings.social_instagram },
    { label: 'Facebook', url: settings.social_facebook },
    { label: 'YouTube', url: settings.social_youtube },
    { label: 'LinkedIn', url: settings.social_linkedin },
  ].filter((item) => isSafeExternalUrl(item.url));

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EF] text-[#303033]">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#54205F] focus:text-white focus:px-4 focus:py-2 focus:rounded"
      >
        Ir para o conteúdo principal
      </a>

      {/* Cream header with horizontal logo mark and purple primary action */}
      <header className="sticky top-0 z-40 bg-[#FFF9EF]/95 backdrop-blur-sm border-b border-[#E0CCE3]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 h-16 md:h-[74px] flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
            aria-label="Glaucia Freitas — Início"
          >
            <BrandLogo variant="light" />
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleNav(e, link.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`text-sm transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    active
                      ? 'text-[#54205F] font-medium border-[#78A928]'
                      : 'text-[#303033] hover:text-[#54205F] border-transparent hover:border-[#78A928]/70'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/livros"
              onClick={(e) => handleNav(e, '/livros')}
              className="hidden lg:inline-flex items-center justify-center rounded-[4px] bg-[#54205F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#41174A] transition-colors whitespace-nowrap shrink-0"
            >
              Conheça os livros
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[4px] text-[#54205F] hover:bg-[#F0E2F1] transition-colors"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="menu-mobile"
            aria-label="Navegação móvel"
            className="lg:hidden border-t border-[#E0CCE3] bg-[#FFF9EF] px-5 py-5"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <li key={link.path}>
                    <a
                      href={link.path}
                      onClick={(e) => handleNav(e, link.path)}
                      aria-current={active ? 'page' : undefined}
                      className={`block py-3 px-2 text-base rounded-[4px] transition-colors ${
                        active
                          ? 'text-[#54205F] font-medium bg-[#F0E2F1]'
                          : 'text-[#303033] hover:bg-[#F0E2F1]/60'
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
            <a
              href="/livros"
              onClick={(e) => handleNav(e, '/livros')}
              className="mt-4 flex w-full items-center justify-center rounded-[4px] bg-[#54205F] px-5 py-3 text-sm font-medium text-white hover:bg-[#41174A] transition-colors"
            >
              Conheça os livros
            </a>
          </nav>
        )}
      </header>

      <main id="conteudo-principal" className="flex-1">
        {children}
      </main>

      <footer className="bg-[#3B1543] text-[#FFF9EF] border-t-2 border-[#78A928]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#F0E2F1]/20">
            <div className="md:col-span-5 space-y-4">
              <a
                href="/"
                onClick={(e) => handleNav(e, '/')}
                className="inline-block hover:opacity-90 transition-opacity"
                aria-label="Glaucia Freitas — Início"
              >
                <BrandLogo variant="dark" />
              </a>
              <p className="font-sans text-sm leading-relaxed text-[#F0E2F1] max-w-[38ch]">
                {settings.slogan}
              </p>
              {settings.contact_email && (
                <p className="text-sm text-[#FFF9EF]">
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="underline underline-offset-4 decoration-[#78A928] hover:text-[#F0E2F1]"
                  >
                    {settings.contact_email}
                  </a>
                </p>
              )}
              {socialItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2">
                  {socialItems.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#F0E2F1] hover:text-white underline underline-offset-4 decoration-[#78A928]/70 hover:decoration-[#78A928] transition-colors"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="font-serif text-base font-medium text-[#F0E2F1]">Navegação</h2>
              <ul className="space-y-2.5 text-sm text-[#EADDF0]">
                {NAV_LINKS.map((link) => (
                  <li key={link.path}>
                    <a
                      href={link.path}
                      onClick={(e) => handleNav(e, link.path)}
                      className="hover:text-white transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="/categorias"
                    onClick={(e) => handleNav(e, '/categorias')}
                    className="hover:text-white transition-colors"
                  >
                    Categorias
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h2 className="font-serif text-base font-medium text-[#F0E2F1]">Livros</h2>
              <ul className="space-y-2.5 text-sm text-[#EADDF0]">
                {books.map((b) => (
                  <li key={b.id}>
                    <a
                      href={`/livros/${b.slug}`}
                      onClick={(e) => handleNav(e, `/livros/${b.slug}`)}
                      className="hover:text-white transition-colors"
                    >
                      {b.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#E0CCE3]">
            <p>
              © {new Date().getFullYear()} Glaucia Freitas — Autora. Todos os direitos reservados.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href="/politica-de-privacidade"
                onClick={(e) => handleNav(e, '/politica-de-privacidade')}
                className="hover:text-white transition-colors"
              >
                Política de privacidade
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/termos-de-uso"
                onClick={(e) => handleNav(e, '/termos-de-uso')}
                className="hover:text-white transition-colors"
              >
                Termos de uso
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/admin"
                onClick={(e) => handleNav(e, '/admin')}
                className="hover:text-white transition-colors"
              >
                Painel editorial
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
