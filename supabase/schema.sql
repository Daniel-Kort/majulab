-- ============================================================================
-- MAJÚ LAB 3D - SCHEMA COMPLETO PARA SUPABASE (PostgreSQL + Auth + RLS)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. TABELA DE PERFIS (RBAC ligado ao auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Função auxiliar sem recursão para checar se o usuário logado é admin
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

-- Trigger para criar perfil automaticamente ao cadastrar no Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do update
  set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impedir que clientes alterem o próprio campo role
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );

-- 2. CATEGORIAS
create table if not exists public.categories (
  id text primary key,
  slug text unique not null,
  name text not null,
  description text default '',
  color text default '#0B5364',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.categories enable row level security;

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. TEMAS ILUSTRADOS
create table if not exists public.themes (
  id text primary key,
  slug text unique not null,
  name text not null,
  primary_color text default '#0B5364',
  accent_color text default '#F25F33',
  shape text default 'cube',
  description text default '',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.themes enable row level security;

drop policy if exists "themes_public_read" on public.themes;
create policy "themes_public_read"
  on public.themes for select
  to anon, authenticated
  using (true);

drop policy if exists "themes_admin_write" on public.themes;
create policy "themes_admin_write"
  on public.themes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. PRODUTOS DO CATÁLOGO
create table if not exists public.products (
  id bigint primary key,
  sku text default '',
  title text not null,
  category text not null default 'sensorial',
  old_price numeric(10, 2) not null default 0,
  price numeric(10, 2) not null check (price > 0),
  badge text default '3D',
  status text not null default 'pronta_entrega' check (status in ('pronta_entrega', 'sob_encomenda', 'esgotado')),
  filament text default 'PLA de fonte renovável',
  variants text default '',
  dimensions text default '',
  theme text default 'cubo',
  image text,
  description text default '',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. CAMPANHAS PROMOCIONAIS
create table if not exists public.campaigns (
  id text primary key,
  slug text default '',
  title text not null,
  subtitle text default '',
  category_slug text default 'all',
  badge_text text default 'CAMPANHA',
  banner_color text default '#0B5364',
  status text not null default 'ativa' check (status in ('ativa', 'agendada', 'pausada')),
  start_date text default '',
  end_date text default '',
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.campaigns enable row level security;

drop policy if exists "campaigns_public_read" on public.campaigns;
create policy "campaigns_public_read"
  on public.campaigns for select
  to anon, authenticated
  using (true);

drop policy if exists "campaigns_admin_write" on public.campaigns;
create policy "campaigns_admin_write"
  on public.campaigns for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. REGRAS DE DESCONTO E CUPONS
create table if not exists public.discounts (
  id text primary key,
  name text not null,
  type text not null default 'cupom' check (type in ('pix', 'cupom', 'geral', 'categoria')),
  code text default '',
  mode text not null default 'percentual' check (mode in ('percentual', 'valor_fixo')),
  value numeric(10, 2) not null check (value > 0),
  min_order numeric(10, 2) not null default 0,
  category_slug text default 'all',
  status text not null default 'ativo' check (status in ('ativo', 'inativo')),
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.discounts enable row level security;

drop policy if exists "discounts_public_read" on public.discounts;
create policy "discounts_public_read"
  on public.discounts for select
  to anon, authenticated
  using (true);

drop policy if exists "discounts_admin_write" on public.discounts;
create policy "discounts_admin_write"
  on public.discounts for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. PEDIDOS CONFIRMADOS (SOMENTE CONFIRMADOS EXPLICITAMENTE)
create table if not exists public.confirmed_orders (
  id text primary key,
  draft_id text unique not null,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text default '',
  payment_method text not null check (payment_method in ('pix', 'cartao')),
  notes text default '',
  coupon_code text default '',
  items jsonb not null,
  subtotal numeric(10, 2) not null check (subtotal > 0),
  discount_amount numeric(10, 2) not null default 0,
  total numeric(10, 2) not null check (total > 0),
  pix_total numeric(10, 2) not null check (pix_total > 0),
  confirmed boolean not null default true check (confirmed = true),
  explicit_confirmation boolean not null default true check (explicit_confirmation = true),
  status text not null default 'confirmado' check (status in ('confirmado', 'em_producao', 'enviado', 'concluido', 'cancelado')),
  confirmed_at text not null,
  confirmed_timestamp bigint not null,
  updated_at text default ''
);

alter table public.confirmed_orders enable row level security;

-- Visitantes e clientes podem inserir APENAS pedidos explicitamente confirmados e válidos
drop policy if exists "confirmed_orders_insert_validated" on public.confirmed_orders;
create policy "confirmed_orders_insert_validated"
  on public.confirmed_orders for insert
  to anon, authenticated
  with check (
    confirmed = true
    and explicit_confirmation = true
    and status = 'confirmado'
    and total > 0
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) > 0
    and length(trim(customer_name)) >= 2
    and length(regexp_replace(customer_phone, '\D', '', 'g')) between 10 and 13
  );

-- Apenas administradores podem visualizar, atualizar status ou remover pedidos confirmados
drop policy if exists "confirmed_orders_admin_select" on public.confirmed_orders;
create policy "confirmed_orders_admin_select"
  on public.confirmed_orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "confirmed_orders_admin_update" on public.confirmed_orders;
create policy "confirmed_orders_admin_update"
  on public.confirmed_orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "confirmed_orders_admin_delete" on public.confirmed_orders;
create policy "confirmed_orders_admin_delete"
  on public.confirmed_orders for delete
  to authenticated
  using (public.is_admin());

-- 8. NEWSLETTER (INSCRIÇÕES REAIS)
create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text unique not null,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "newsletter_public_insert" on public.newsletter_subscribers;
create policy "newsletter_public_insert"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (length(trim(email)) >= 5 and position('@' in email) > 1);

drop policy if exists "newsletter_admin_read" on public.newsletter_subscribers;
create policy "newsletter_admin_read"
  on public.newsletter_subscribers for select
  to authenticated
  using (public.is_admin());

-- 9. BRIEFINGS DE PERSONALIZADOS
create table if not exists public.custom_order_requests (
  id bigint generated always as identity primary key,
  customer_name text default '',
  theme text not null,
  size text default '',
  deadline text default '',
  notes text default '',
  reference_filename text default '',
  created_at timestamptz not null default now()
);

alter table public.custom_order_requests enable row level security;

drop policy if exists "custom_orders_public_insert" on public.custom_order_requests;
create policy "custom_orders_public_insert"
  on public.custom_order_requests for insert
  to anon, authenticated
  with check (length(trim(theme)) >= 2);

drop policy if exists "custom_orders_admin_read" on public.custom_order_requests;
create policy "custom_orders_admin_read"
  on public.custom_order_requests for select
  to authenticated
  using (public.is_admin());

-- 10. SEED INICIAL (CATEGORIAS, TEMAS E CAMPANHA DE NATAL)
insert into public.categories (id, slug, name, description, color, created_at)
values
  ('cat_sensorial', 'sensorial', 'Sensoriais & Fidgets', 'Peças com movimento tátil, espirais e texturas para relaxamento, foco e regulação.', '#0B5364', 1),
  ('cat_educativo', 'educativo', 'Jogos Pedagógicos', 'Desafios lógicos, blocos, quebra-cabeças e atividades didáticas em 3D.', '#1D8EA6', 2),
  ('cat_terapeutico', 'terapeutico', 'Recursos Terapêuticos', 'Recursos para treino motor fino, coordenação motora, alfabetização e autonomia.', '#F25F33', 3),
  ('cat_natal', 'natal', 'Campanha de Natal', 'Presépios afetivos, cenários decorativos, árvores e enfeites especiais de Natal.', '#D94A20', 4)
on conflict (id) do nothing;

insert into public.themes (id, slug, name, primary_color, accent_color, shape, description, created_at)
values
  ('thm_cubo', 'cubo', 'Cubo / Peça Tátil', '#0B5364', '#F25F33', 'cube', 'Ilustração geométrica modular 3D', 1),
  ('thm_estrela', 'estrela', 'Estrela Geométrica', '#1D8EA6', '#F25F33', 'star', 'Forma estrelada em relevo 3D', 2),
  ('thm_circulo', 'circulo', 'Discos & Engrenagens', '#0B5364', '#F5B027', 'rings', 'Anéis concêntricos em camadas', 3),
  ('thm_prisma', 'prisma', 'Prisma Criativo', '#5B4B8A', '#F25F33', 'prism', 'Sólido facetado em impressão 3D', 4)
on conflict (id) do nothing;

insert into public.campaigns (id, slug, title, subtitle, category_slug, badge_text, banner_color, status, start_date, end_date, created_at, updated_at)
values
  ('cmp_natal', 'natal', 'Campanha de Natal Majú Lab 3D', 'Presépios artesanais, árvores da família e cenários festivos iluminados em impressão 3D', 'natal', 'Edição Especial de Natal', '#0B5364', 'ativa', '', '', 1, 1)
on conflict (id) do nothing;

-- 11. STORAGE BUCKET PARA FOTOS DE PRODUTOS (APENAS JPG, PNG, WEBP ATÉ 5MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================================
-- IMPORTANTE: APÓS CRIAR SUA CONTA ADMIN NO SUPABASE AUTH (Authentication > Users),
-- PROMOVA SEU USUÁRIO PARA ADMIN RODANDO NO SQL EDITOR:
--
--   update public.profiles
--   set role = 'admin'
--   where email = 'admin@majulab3d.com.br';
-- ============================================================================
