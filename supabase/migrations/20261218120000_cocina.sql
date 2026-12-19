-- Cocina: recetario (solo lectura), hogar compartido, despensa, lista de la compra,
-- favoritas y fotos propias.

-- ── Catálogo ────────────────────────────────────────────────────────────────
create table public.ingredients (
  id         text primary key,
  name_es    text not null,
  aliases    text[] not null default '{}',
  is_staple  boolean not null default false,
  category   text not null
);

create table public.recipes (
  id           text primary key,
  title_es     text not null,
  summary      text not null default '',
  minutes      int not null,
  difficulty   text not null check (difficulty in ('sencilla','elaborada')),
  meal         text not null check (meal in ('desayuno','comida','snack','postre')),
  tags         text[] not null default '{}',
  servings     int not null default 2,
  protein_g    int,
  image_url    text not null,
  image_credit text not null,
  source_name  text not null,
  source_url   text not null,
  steps        text[] not null
);

create table public.recipe_ingredients (
  recipe_id     text not null references public.recipes(id) on delete cascade,
  position      int not null,
  ingredient_id text not null references public.ingredients(id),
  quantity      text not null default '',
  note          text,
  optional      boolean not null default false,
  primary key (recipe_id, position)
);
create index recipe_ingredients_ingredient_idx on public.recipe_ingredients (ingredient_id);

alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
revoke all on public.ingredients, public.recipes, public.recipe_ingredients from anon, authenticated;
grant select on public.ingredients, public.recipes, public.recipe_ingredients to authenticated;
create policy "read ingredients" on public.ingredients for select to authenticated using (true);
create policy "read recipes" on public.recipes for select to authenticated using (true);
create policy "read recipe ingredients" on public.recipe_ingredients for select to authenticated using (true);

-- ── Hogar ───────────────────────────────────────────────────────────────────
create table public.households (
  id   uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

create or replace function public.my_household_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$ select household_id from public.household_members where user_id = auth.uid() $$;
revoke all on function public.my_household_ids() from public, anon;
grant execute on function public.my_household_ids() to authenticated;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
revoke all on public.households, public.household_members from anon, authenticated;
grant select on public.households, public.household_members to authenticated;
create policy "read my households" on public.households for select to authenticated
  using (id in (select public.my_household_ids()));
create policy "read my household members" on public.household_members for select to authenticated
  using (household_id in (select public.my_household_ids()));

-- ── Despensa y lista ────────────────────────────────────────────────────────
create table public.pantry_items (
  household_id  uuid not null references public.households(id) on delete cascade,
  ingredient_id text not null references public.ingredients(id),
  added_at      timestamptz not null default now(),
  primary key (household_id, ingredient_id)
);

create table public.shopping_items (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households(id) on delete cascade,
  ingredient_id  text references public.ingredients(id),
  text           text not null,
  quantity       text,
  done           boolean not null default false,
  from_recipe_id text references public.recipes(id) on delete set null,
  created_at     timestamptz not null default now()
);
-- Una línea pendiente por ingrediente y receta: pulsar dos veces no duplica,
-- y dos recetas con el mismo ingrediente conservan cada una su cantidad.
create unique index shopping_items_open_ingredient_uq
  on public.shopping_items (household_id, ingredient_id, coalesce(from_recipe_id, ''))
  where done = false and ingredient_id is not null;

create table public.recipe_favorites (
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipe_id text not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table public.recipe_photos (
  household_id uuid not null references public.households(id) on delete cascade,
  recipe_id    text not null references public.recipes(id) on delete cascade,
  path         text not null,
  primary key (household_id, recipe_id)
);

alter table public.pantry_items enable row level security;
alter table public.shopping_items enable row level security;
alter table public.recipe_favorites enable row level security;
alter table public.recipe_photos enable row level security;
revoke all on public.pantry_items, public.shopping_items, public.recipe_favorites, public.recipe_photos from anon;
grant select, insert, update, delete
  on public.pantry_items, public.shopping_items, public.recipe_favorites, public.recipe_photos to authenticated;

create policy "household pantry" on public.pantry_items for all to authenticated
  using (household_id in (select public.my_household_ids()))
  with check (household_id in (select public.my_household_ids()));
create policy "household shopping" on public.shopping_items for all to authenticated
  using (household_id in (select public.my_household_ids()))
  with check (household_id in (select public.my_household_ids()));
create policy "own favorites" on public.recipe_favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "household photos" on public.recipe_photos for all to authenticated
  using (household_id in (select public.my_household_ids()))
  with check (household_id in (select public.my_household_ids()));

-- ── Storage: fotos propias, carpeta = id del hogar ─────────────────────────
insert into storage.buckets (id, name, public)
values ('recipe-photos', 'recipe-photos', false)
on conflict (id) do nothing;

create policy "household recipe photos read" on storage.objects for select to authenticated
  using (bucket_id = 'recipe-photos'
         and (storage.foldername(name))[1]::uuid in (select public.my_household_ids()));
create policy "household recipe photos write" on storage.objects for insert to authenticated
  with check (bucket_id = 'recipe-photos'
              and (storage.foldername(name))[1]::uuid in (select public.my_household_ids()));
create policy "household recipe photos update" on storage.objects for update to authenticated
  using (bucket_id = 'recipe-photos'
         and (storage.foldername(name))[1]::uuid in (select public.my_household_ids()));
create policy "household recipe photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'recipe-photos'
         and (storage.foldername(name))[1]::uuid in (select public.my_household_ids()));

-- ── Hogar de Daniel y Elena ─────────────────────────────────────────────────
with h as (insert into public.households (name) values ('Casa') returning id)
insert into public.household_members (household_id, user_id)
select h.id, p.id from h, public.profiles p where p.username in ('daniel', 'ELENA');
