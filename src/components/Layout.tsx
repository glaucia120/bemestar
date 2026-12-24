import { Menu, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Book, SiteSettings } from '../../shared/types.ts';
import { isSafeExternalUrl } from '../../shared/types.ts';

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
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] text-[#1F2D26]">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#234C38] focus:text-white focus:px-4 focus:py-2 focus:rounded"
      >
        Ir para o conteúdo principal
      </a>

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F5F1E8]/95 backdrop-blur-sm border-b border-[#D8C6A5]/65">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line typographic wordmark */}
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="font-serif text-[21px] font-medium tracking-[-0.01em] text-[#1F2D26] hover:text-[#234C38] transition-colors whitespace-nowrap shrink-0"
          >
            Glaucia Freitas
          </a>

          {/* Zone 2: 5 clean single-line navigation links */}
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
                  className={`text-sm transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
                    active
                      ? 'text-[#234C38] font-medium border-[#234C38]'
                      : 'text-[#4B5851] hover:text-[#234C38] border-transparent hover:border-[#88A77C]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button (desktop) / Hamburger (mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/livros"
              onClick={(e) => handleNav(e, '/livros')}
              className="hidden lg:inline-flex items-center justify-center rounded-[4px] bg-[#234C38] px-5 py-2.5 text-sm font-medium text-[#F5F1E8] hover:bg-[#1A3A2A] transition-colors whitespace-nowrap shrink-0"
            >
              Conheça os livros
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[4px] text-[#1F2D26] hover:bg-[#EBE4D6] transition-colors"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Accessible mobile navigation panel */}
        {menuOpen && (
          <nav
            id="menu-mobile"
            aria-label="Navegação móvel"
            className="lg:hidden border-t border-[#D8C6A5]/65 bg-[#F5F1E8] px-5 py-5"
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
                          ? 'text-[#234C38] font-medium bg-[#EBE4D6]/70'
                          : 'text-[#2B3831] hover:bg-[#EBE4D6]/50'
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
              className="mt-4 flex w-full items-center justify-center rounded-[4px] bg-[#234C38] px-5 py-3 text-sm font-medium text-[#F5F1E8] hover:bg-[#1A3A2A] transition-colors"
            >
              Conheça os livros
            </a>
          </nav>
        )}
      </header>

      <main id="conteudo-principal" className="flex-1">
        {children}
      </main>

      <footer className="bg-[#1E3B2D] text-[#F5F1E8] border-t border-[#234C38]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#F5F1E8]/15">
            <div className="md:col-span-5 space-y-4">
              <a
                href="/"
                onClick={(e) => handleNav(e, '/')}
                className="font-serif text-2xl font-medium tracking-[-0.01em] text-[#F5F1E8] inline-block"
              >
                Glaucia Freitas
              </a>
              <p className="font-sans text-sm leading-relaxed text-[#E3DED2] max-w-[38ch]">
                {settings.slogan}
              </p>
              {settings.contact_email && (
                <p className="text-sm text-[#D8C6A5]">
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="underline underline-offset-4 decoration-[#D8C6A5]/50 hover:decoration-[#D8C6A5]"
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
                      className="text-sm text-[#E3DED2] hover:text-[#D8C6A5] underline underline-offset-4 decoration-[#F5F1E8]/25 hover:decoration-[#D8C6A5] transition-colors"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="font-serif text-base font-medium text-[#D8C6A5]">Navegação</h2>
              <ul className="space-y-2.5 text-sm text-[#E3DED2]">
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
              <h2 className="font-serif text-base font-medium text-[#D8C6A5]">Livros</h2>
              <ul className="space-y-2.5 text-sm text-[#E3DED2]">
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

          <div className="pt-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#C7D0C8]">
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
