-- Sécurité — Le Fil du Lord
-- À exécuter dans l'éditeur SQL de Supabase, APRÈS avoir créé ton compte admin
-- (Authentication → Users → Add user, avec ton e-mail et un mot de passe fort).
--
-- Effet :
--   * le public (clé anon) ne peut lire que les articles publiés ;
--   * seul un utilisateur connecté (le dashboard /admin) peut lire sujets, journaux et tous les articles ;
--   * la pipeline GitHub Actions utilise SUPABASE_SERVICE_ROLE_KEY : elle ignore le RLS, rien ne change pour elle.
--
-- Idempotent : peut être relancé.

alter table public.articles enable row level security;
alter table public.sujets   enable row level security;
alter table public.journaux enable row level security;

-- Articles : lecture publique des articles publiés uniquement
drop policy if exists "articles_lecture_publique" on public.articles;
create policy "articles_lecture_publique"
  on public.articles for select
  to anon, authenticated
  using (statut = 'published');

-- Articles : l'admin connecté voit tout (brouillons, refusés)
drop policy if exists "articles_lecture_admin" on public.articles;
create policy "articles_lecture_admin"
  on public.articles for select
  to authenticated
  using (true);

-- Sujets et journaux : réservés à l'admin connecté
drop policy if exists "sujets_lecture_admin" on public.sujets;
create policy "sujets_lecture_admin"
  on public.sujets for select
  to authenticated
  using (true);

drop policy if exists "journaux_lecture_admin" on public.journaux;
create policy "journaux_lecture_admin"
  on public.journaux for select
  to authenticated
  using (true);

-- Aucune politique d'écriture : seules les clés service_role (pipeline) peuvent écrire.

-- Recherche plein texte en français (optionnel, utile quand le nombre d'articles augmente)
create index if not exists articles_recherche_idx
  on public.articles
  using gin (to_tsvector('french', coalesce(titre, '') || ' ' || coalesce(contenu, '')));
