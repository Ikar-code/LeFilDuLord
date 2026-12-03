-- Chapeau des articles (2 phrases affichées sur l'accueil et sous le titre)
-- À exécuter dans Supabase (SQL Editor). Idempotent : peut être relancé sans risque.

alter table public.articles add column if not exists chapeau text;

-- Les anciens articles gardent chapeau = null : le site affiche alors un extrait propre
-- (phrases complètes) du début de l'article.
