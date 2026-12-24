-- =============================================================================
-- Glaucia Freitas — Autora
-- Migration inicial para Supabase (PostgreSQL)
-- Tabelas: profiles, categories, books, articles, site_settings, contact_messages
-- Inclui indices, triggers de updated_at, politicas RLS e bucket de imagens.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Funcao auxiliar para updated_at
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES (administradores vinculados ao auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default 'Glaucia Freitas',
  role text not null default 'reader' check (role in ('admin', 'reader')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text not null default '',
  image_url text not null default '',
  display_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_order on public.categories(display_order);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 3. BOOKS
-- -----------------------------------------------------------------------------
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  slug text unique not null,
  category text not null default 'Desenvolvimento pessoal',
  short_description text not null default '',
  commercial_description text not null default '',
  content_presentation text not null default '',
  themes text[] not null default '{}',
  target_audience text[] not null default '{}',
  reading_benefits text[] not null default '{}',
  cover_url text not null default '',
  cover_theme text not null default 'forest' check (cover_theme in ('forest', 'navy', 'sage')),
  amazon_url text not null default '',
  google_play_url text not null default '',
  display_order integer not null default 1,
  status text not null default 'published' check (status in ('published', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_books_status_order on public.books(status, display_order);

create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. ARTICLES
-- -----------------------------------------------------------------------------
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  slug text unique not null,
  excerpt text not null default '',
  content text not null default '',
  featured_image_url text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  author_name text not null default 'Glaucia Freitas',
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  seo_title text not null default '',
  seo_description text not null default '',
  keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_articles_public on public.articles(status, published_at desc);
create index if not exists idx_articles_category on public.articles(category_id);

create trigger trg_articles_updated_at
  before update on public.articles
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 5. SITE_SETTINGS (registro unico)
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Glaucia Freitas — Autora',
  slogan text not null default 'Cuidar de si é o começo de uma vida melhor.',
  institutional_description text not null default 'Glaucia Freitas é autora de livros voltados ao desenvolvimento pessoal, ao bem-estar e à qualidade de vida.',
  contact_email text not null default '',
  canonical_url text not null default 'https://glauciafreitas.vercel.app',
  author_photo_url text not null default '',
  social_instagram text not null default '',
  social_facebook text not null default '',
  social_youtube text not null default '',
  social_linkedin text not null default '',
  seo_default_title text not null default 'Glaucia Freitas — Autora | Bem-Estar e Desenvolvimento Pessoal',
  seo_default_description text not null default 'Cuidar de si é o começo de uma vida melhor. Conheça os livros e artigos de Glaucia Freitas sobre bem-estar, equilíbrio emocional e autoconhecimento.',
  default_og_image_url text not null default '',
  updated_at timestamptz not null default now()
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 6. CONTACT_MESSAGES
-- -----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null default 'Contato pelo site',
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.articles enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;

-- profiles
create policy "Admin pode ler perfis"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Apenas admin altera perfis"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- categories
create policy "Leitura publica de categorias"
  on public.categories for select
  using (true);

create policy "Admin gerencia categorias"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- books
create policy "Leitura publica de livros publicados"
  on public.books for select
  using (status = 'published' or public.is_admin());

create policy "Admin gerencia livros"
  on public.books for all
  using (public.is_admin())
  with check (public.is_admin());

-- articles (rascunhos e agendados futuros nunca expostos publicamente)
create policy "Leitura publica somente de artigos publicados"
  on public.articles for select
  using (
    public.is_admin()
    or status = 'published'
    or (status = 'scheduled' and published_at is not null and published_at <= now())
  );

create policy "Admin gerencia artigos"
  on public.articles for all
  using (public.is_admin())
  with check (public.is_admin());

-- site_settings
create policy "Leitura publica das configuracoes do site"
  on public.site_settings for select
  using (true);

create policy "Admin atualiza configuracoes do site"
  on public.site_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- contact_messages
create policy "Envio publico de mensagem de contato"
  on public.contact_messages for insert
  with check (char_length(name) >= 2 and char_length(message) >= 10);

create policy "Admin gerencia mensagens de contato"
  on public.contact_messages for select
  using (public.is_admin());

create policy "Admin atualiza ou exclui mensagens"
  on public.contact_messages for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin exclui mensagens"
  on public.contact_messages for delete
  using (public.is_admin());

-- =============================================================================
-- STORAGE BUCKET PARA IMAGENS EDITORIAIS
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'editorial-media',
  'editorial-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Leitura publica de imagens editoriais"
  on storage.objects for select
  using (bucket_id = 'editorial-media');

create policy "Admin envia imagens editoriais"
  on storage.objects for insert
  with check (bucket_id = 'editorial-media' and public.is_admin());

create policy "Admin atualiza imagens editoriais"
  on storage.objects for update
  using (bucket_id = 'editorial-media' and public.is_admin());

create policy "Admin exclui imagens editoriais"
  on storage.objects for delete
  using (bucket_id = 'editorial-media' and public.is_admin());

-- =============================================================================
-- DADOS INICIAIS (sem links comerciais ficticios e sem biografia inventada)
-- =============================================================================
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

insert into public.categories (name, slug, description, display_order) values
  ('Emagrecimento e Hábitos Saudáveis', 'emagrecimento-e-habitos-saudaveis', 'Reflexões e práticas acessíveis para cultivar constância, alimentação equilibrada e cuidado sem culpa.', 1),
  ('Ansiedade e Saúde Emocional', 'ansiedade-e-saude-emocional', 'Caminhos para desacelerar a mente, reconhecer emoções e construir serenidade no cotidiano.', 2),
  ('Bem-Estar e Qualidade de Vida', 'bem-estar-e-qualidade-de-vida', 'Um olhar integrado sobre ritmo, presença, ambiente e escolhas que sustentam uma vida equilibrada.', 3),
  ('Autoconhecimento e Desenvolvimento Pessoal', 'autoconhecimento-e-desenvolvimento-pessoal', 'Ideias e exercícios de reflexão para alinhar hábitos, propósito e escolhas conscientes.', 4)
on conflict (slug) do nothing;

insert into public.books (
  title, subtitle, slug, category, short_description, commercial_description,
  content_presentation, themes, target_audience, reading_benefits,
  cover_url, cover_theme, amazon_url, google_play_url, display_order, status
) values
  (
    'Emagreça de uma Vez por Todas',
    'Estratégias realistas para emagrecer sem sofrimento e sem culpa.',
    'emagreca-de-uma-vez-por-todas',
    'Emagrecimento consciente',
    'Uma abordagem realista para compreender o processo de emagrecimento e construir hábitos saudáveis, respeitando seu ritmo e sua rotina.',
    'Emagrecer não precisa ser uma jornada marcada por culpa, sofrimento ou cobranças constantes. Este livro apresenta uma abordagem realista para compreender o processo de emagrecimento e desenvolver hábitos mais saudáveis, respeitando seu ritmo e sua realidade.',
    'Ao longo das páginas, a leitura convida a observar a relação com a alimentação, a rotina e as escolhas diárias de forma gentil e consistente.',
    array['Emagrecimento consciente', 'Hábitos saudáveis', 'Relação equilibrada com a alimentação', 'Constância', 'Qualidade de vida'],
    array['Pessoas que desejam desenvolver uma relação mais tranquila com a alimentação.', 'Leitores cansados de ciclos de restrição severa e cobrança excessiva.', 'Quem busca construir hábitos possíveis de manter na rotina real.'],
    array['Mais clareza sobre os fatores cotidianos que influenciam os hábitos alimentares.', 'Estímulo à construção gradual de constância, sem rigidez desnecessária.', 'Reflexões práticas para alinhar autocuidado e qualidade de vida.'],
    'https://ik.imagekit.io/l1iymticx/Glaucia/1-emagrecer-livro-600.jpg',
    'forest',
    '',
    '',
    1,
    'published'
  ),
  (
    'Acalme a Ansiedade',
    'Um guia prático para encontrar paz interior e retomar o controle da sua vida.',
    'acalme-a-ansiedade',
    'Saúde emocional',
    'Reflexões e orientações práticas para compreender melhor as emoções e cultivar tranquilidade em meio ao ritmo acelerado do dia a dia.',
    'Quando a mente não desacelera, até os momentos mais simples podem se tornar difíceis. Este livro apresenta reflexões e orientações práticas para compreender melhor as emoções, desenvolver o autoconhecimento e cultivar uma relação mais equilibrada com os pensamentos e sentimentos.',
    'Com linguagem acolhedora e direta, a obra aborda situações comuns da rotina em que a inquietação mental se faz presente.',
    array['Ansiedade', 'Autoconhecimento', 'Tranquilidade interior', 'Equilíbrio emocional', 'Práticas para o cotidiano'],
    array['Leitores que sentem a mente frequentemente agitada e desejam desacelerar.', 'Pessoas interessadas em compreender melhor os próprios pensamentos e emoções.', 'Quem procura práticas simples de pausa e presença para o dia a dia.'],
    array['Olhar mais atento sobre gatilhos e padrões emocionais cotidianos.', 'Convite à criação de pequenas pausas de calma e autoconhecimento.', 'Abordagem respeitosa que valoriza o equilíbrio emocional como prática contínua.'],
    'https://ik.imagekit.io/l1iymticx/Glaucia/2-ansiedade-livro-600.jpg',
    'navy',
    '',
    '',
    2,
    'published'
  ),
  (
    'Bem-Estar Integrativo (Visão Holística)',
    'O caminho para uma vida equilibrada e com propósito.',
    'bem-estar-integrativo',
    'Bem-estar integral',
    'Uma jornada estruturada em cinco pilares essenciais — propósito, conexão, presença, ritmo e ambiente — e um plano de 21 dias de integração.',
    'Uma vida equilibrada não depende de uma única mudança, mas da maneira como diferentes áreas da nossa existência se conectam. Este livro apresenta cinco pilares fundamentais: propósito, conexão, presença, ritmo e ambiente.',
    'A proposta convida o leitor a enxergar o cuidado consigo de forma ampla e inclui um plano de 21 dias de integração para experimentar novas práticas no próprio ritmo.',
    array['Propósito', 'Conexão', 'Presença', 'Ritmo', 'Ambiente', 'Autoconhecimento', 'Plano de 21 dias de integração'],
    array['Pessoas que desejam cuidar da vida de forma integral.', 'Leitores que buscam alinhar rotina, ambiente, relações e propósito pessoal.', 'Quem aprecia uma jornada estruturada para experimentar novas práticas aos poucos.'],
    array['Visão integrada das áreas que sustentam o bem-estar no cotidiano.', 'Organização clara em cinco pilares fáceis de retomar e revisar.', 'Roteiro gradual de 21 dias para experimentar mudanças no próprio ritmo.'],
    'https://ik.imagekit.io/l1iymticx/Glaucia/3-bem-estar-integrativo-livro-600.jpg',
    'sage',
    '',
    '',
    3,
    'published'
  )
on conflict (slug) do nothing;
