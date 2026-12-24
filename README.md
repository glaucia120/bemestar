# Glaucia Freitas — Website Oficial da Autora

Plataforma editorial responsiva para apresentação da autora Glaucia Freitas, divulgação dos seus três livros publicados, blog administrável e painel privado de gestão de conteúdo.

## Estrutura do Projeto

- `/` — Página inicial editorial (7 seções)
- `/livros` — Catálogo completo de livros
- `/livros/:slug` — Páginas individuais de cada livro com links configuráveis para Amazon e Google Play Livros
- `/sobre-glaucia-freitas` — Página institucional da autora com área substituível para fotografia oficial
- `/artigos` — Blog com busca e filtro por categoria
- `/artigos/:slug` — Página de leitura com Schema.org `Article` e artigos relacionados
- `/contato` — Formulário real de contato com caixa de entrada no painel administrativo
- `/politica-de-privacidade` e `/termos-de-uso` — Páginas legais
- `/admin` — Painel editorial protegido por autenticação
- `/sitemap.xml` e `/robots.txt` — Gerados dinamicamente a partir dos livros e artigos publicados

## Como executar localmente

```bash
npm install
npm run dev
```

Para validar tipos e gerar a build de produção:

```bash
npm run lint
npm run build
npm run start
```

## Capas oficiais dos livros

Por padrão, as capas são buscadas em `/public/images/books/`:

- `/public/images/books/emagreca-de-uma-vez-por-todas.jpg`
- `/public/images/books/acalme-a-ansiedade.jpg`
- `/public/images/books/bem-estar-integrativo.jpg`

Você também pode enviar a capa oficial de cada livro (e a fotografia oficial da autora) diretamente pelo painel **`/admin` → Livros / Configurações**. Enquanto um arquivo oficial não for adicionado, o site exibe uma sobrecapa tipográfica editorial com as cores da marca.

## Acesso ao painel administrativo (`/admin`)

1. Não existem senhas padrão fixas no código.
2. Defina `ADMIN_PASSCODE` no arquivo `.env` / painel de variáveis do servidor **ou** acesse `/admin` pela primeira vez para concluir o **cadastro inicial único** do administrador (a senha é protegida por hash `scrypt` com salt aleatório).
3. Após o primeiro cadastro (ou quando `ADMIN_PASSCODE` estiver definido), o formulário de configuração inicial é bloqueado automaticamente.

## Migração para Supabase (opcional)

Como este ambiente foi iniciado sem banco de dados Cloud SQL habilitado, a aplicação utiliza armazenamento persistente no servidor (`data/store.json`) para funcionar imediatamente.

Para implantar usando **Supabase (PostgreSQL + Auth + Storage)**:

1. Crie um projeto no Supabase.
2. Execute o script SQL em `supabase/migrations/001_initial_schema.sql` no SQL Editor do Supabase (ele cria `profiles`, `categories`, `books`, `articles`, `site_settings`, `contact_messages`, índices, políticas RLS e o bucket `editorial-media`).
3. Crie o usuário administrador manualmente no **Supabase Authentication** e promova-o em `public.profiles`:
   ```sql
   insert into public.profiles (id, email, name, role)
   values ('UUID_DO_USUARIO', 'seu-email@dominio.com', 'Glaucia Freitas', 'admin');
   ```
4. Preencha as variáveis de ambiente descritas em `.env.example` (nunca exponha a chave `service_role` no navegador).

## Publicação na Vercel

1. Envie o repositório para o GitHub.
2. Importe o repositório na Vercel.
3. Configure as variáveis de ambiente (`APP_URL`, `ADMIN_PASSCODE` e, se desejar usar Supabase, `SUPABASE_URL` e `SUPABASE_ANON_KEY`).
4. O comando de build padrão é `npm run build`.
