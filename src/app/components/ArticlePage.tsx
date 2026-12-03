import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { supabase } from "../../utils/supabase/client";
import { labelCategorie } from "../categories";
import { SITE_URL, SITE_NAME, extrait, useSeo } from "../lib/seo";
import { chapeauDe, domaine, formatCourt, formatDateLongue, parseContenu, tempsLecture } from "../lib/texte";

interface Article {
  id: string;
  titre: string;
  contenu: string;
  chapeau?: string | null;
  date_publication: string;
  date_creation: string;
  statut: string;
  score: number;
  categorie?: string;
  sujet_id?: string;
  image_url?: string | null;
  sources?: { titre?: string; url: string }[] | null;
}

interface Liee {
  id: string;
  titre: string;
  categorie?: string | null;
  date_publication: string;
}

const font = { fontFamily: "var(--font-body)" } as const;
const fontTitre = { fontFamily: "var(--font-display)" } as const;

export function ArticlePage() {
  const { id } = useParams<{ id: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [liees, setLiees] = useState<Liee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const { data, error } = await supabase
          .from("articles")
          .select("*")
          .eq("id", id)
          .eq("statut", "published")
          .single();

        if (error) throw new Error(error.message);
        if (!annule) {
          setArticle(data);
          window.scrollTo(0, 0);
        }
      } catch (e: any) {
        console.error("Error loading article:", e);
        if (!annule) setError(e.message);
      } finally {
        if (!annule) setLoading(false);
      }
    }
    load();
    return () => {
      annule = true;
    };
  }, [id]);

  // « À lire aussi » : d'abord la même rubrique, complétée par les derniers articles.
  useEffect(() => {
    if (!article) return;
    let annule = false;
    async function chargerLiees() {
      const colonnes = "id,titre,categorie,date_publication";
      const base = () =>
        supabase.from("articles").select(colonnes).eq("statut", "published").neq("id", article!.id);

      const memeRubrique = article!.categorie
        ? await base().eq("categorie", article!.categorie).order("date_publication", { ascending: false }).limit(3)
        : { data: [] as Liee[] };
      let resultat = (memeRubrique.data ?? []) as Liee[];

      if (resultat.length < 3) {
        const { data } = await base().order("date_publication", { ascending: false }).limit(6);
        for (const a of (data ?? []) as Liee[]) {
          if (resultat.length >= 3) break;
          if (!resultat.some((r) => r.id === a.id)) resultat.push(a);
        }
      }
      if (!annule) setLiees(resultat);
    }
    chargerLiees().catch(() => {});
    return () => {
      annule = true;
    };
  }, [article]);

  const chapeau = useMemo(() => (article ? chapeauDe(article) : ""), [article]);
  const blocs = useMemo(() => (article ? parseContenu(article.contenu) : []), [article]);

  useSeo({
    title: article?.titre ?? "Article",
    description: article ? extrait(chapeau) : undefined,
    path: `/article/${id}`,
    image: article?.image_url ?? null,
    type: "article",
    noindex: !article,
    jsonLd: article
      ? {
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: article.titre,
          description: extrait(chapeau),
          datePublished: article.date_publication,
          dateModified: article.date_publication,
          image: article.image_url ? [article.image_url] : undefined,
          inLanguage: "fr",
          mainEntityOfPage: `${SITE_URL}/article/${article.id}`,
          author: { "@type": "Organization", name: SITE_NAME },
          publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        }
      : null,
  });

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="inline-flex flex-col items-center gap-3" role="status">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground" style={font}>
            Chargement de l'article…
          </span>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-accent text-sm mb-4" style={font}>
          {error || "Article introuvable."}
        </p>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground underline" style={font}>
          ← Retour à l'accueil
        </Link>
      </div>
    );
  }

  // Seules les URL http(s) sont affichées comme liens
  const sources = (Array.isArray(article.sources) ? article.sources : []).filter(
    (s) => s && typeof s.url === "string" && /^https?:\/\//i.test(s.url)
  );
  const minutes = tempsLecture(article.contenu);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-16">
      <Link
        to="/"
        className="inline-block text-sm text-muted-foreground hover:text-accent transition-colors mb-8"
        style={font}
      >
        ← Retour à l'accueil
      </Link>

      <article>
        <header className="mb-8">
          {article.categorie && (
            <Link
              to={`/?categorie=${encodeURIComponent(article.categorie)}`}
              className="inline-block text-xs font-semibold tracking-widest uppercase text-accent hover:underline underline-offset-4 mb-4"
              style={font}
            >
              {labelCategorie(article.categorie)}
            </Link>
          )}
          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-bold leading-[1.15] tracking-tight text-foreground text-balance mb-5"
            style={fontTitre}
          >
            {article.titre}
          </h1>
          <p className="text-lg sm:text-xl leading-relaxed text-foreground/80 mb-6" style={fontTitre}>
            {chapeau}
          </p>

          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground pt-4 border-t border-border"
            style={font}
          >
            <time dateTime={article.date_publication} className="capitalize">
              {formatDateLongue(article.date_publication)}
            </time>
            <span aria-hidden="true">·</span>
            <span>{minutes} min de lecture</span>
            <span aria-hidden="true">·</span>
            <span>
              Rédigé et vérifié par IA
              {sources.length > 0 ? ` · ${sources.length} source${sources.length > 1 ? "s" : ""}` : ""}
            </span>
          </div>
        </header>

        {article.image_url && (
          <figure className="mb-10">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-sm bg-secondary">
              <img
                src={article.image_url}
                alt=""
                width={1200}
                height={675}
                className="w-full h-full object-cover"
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <figcaption className="mt-2 text-xs text-muted-foreground" style={font}>
              Photo d'illustration, sans lien direct avec les personnes ou organisations citées.
            </figcaption>
          </figure>
        )}

        <div className="max-w-[40rem] mx-auto">
          {blocs.map((bloc, i) => {
            if (bloc.type === "titre") {
              return (
                <h2
                  key={i}
                  className="text-2xl font-bold leading-snug tracking-tight text-foreground mt-10 mb-3"
                  style={fontTitre}
                >
                  {bloc.texte}
                </h2>
              );
            }
            if (bloc.type === "liste") {
              return (
                <ul key={i} className="my-6 space-y-3 border-l-2 border-accent pl-5">
                  {bloc.items.map((item, j) => (
                    <li key={j} className="text-[1.0625rem] leading-[1.75] text-foreground" style={font}>
                      {item}
                    </li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={i} className="mb-5 text-[1.0625rem] leading-[1.8] text-foreground" style={font}>
                {bloc.texte}
              </p>
            );
          })}

          {sources.length > 0 && (
            <section className="mt-12 pt-6 border-t border-border" aria-labelledby="sources-titre">
              <h2
                id="sources-titre"
                className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-3"
                style={font}
              >
                Sources
              </h2>
              <ol className="space-y-2 list-decimal list-inside marker:text-muted-foreground">
                {sources.map((s, i) => (
                  <li key={i} className="text-sm text-foreground" style={font}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-accent hover:underline underline-offset-2 break-words"
                    >
                      {s.titre || domaine(s.url)}
                    </a>
                    <span className="text-muted-foreground"> · {domaine(s.url)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <aside className="mt-8 rounded-sm bg-secondary px-4 py-3 text-xs leading-relaxed text-muted-foreground" style={font}>
            Cet article est rédigé par une IA à partir de sources publiques, puis relu automatiquement. Une erreur ?
            Consultez notre{" "}
            <Link to="/a-propos" className="text-accent underline underline-offset-2">
              méthode
            </Link>{" "}
            et comparez avec les sources ci-dessus.
          </aside>
        </div>
      </article>

      {liees.length > 0 && (
        <section className="mt-16 pt-8 border-t border-border" aria-labelledby="lire-aussi">
          <h2
            id="lire-aussi"
            className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-5"
            style={font}
          >
            À lire aussi
          </h2>
          <ul className="grid gap-6 sm:grid-cols-3">
            {liees.map((a) => (
              <li key={a.id}>
                <Link to={`/article/${a.id}`} className="group block">
                  {a.categorie && (
                    <span className="block text-[11px] font-semibold tracking-widest uppercase text-accent mb-1" style={font}>
                      {labelCategorie(a.categorie)}
                    </span>
                  )}
                  <span
                    className="block text-base font-bold leading-snug text-foreground group-hover:text-accent transition-colors"
                    style={fontTitre}
                  >
                    {a.titre}
                  </span>
                  <time className="block text-xs text-muted-foreground mt-1" style={font}>
                    {formatCourt(a.date_publication)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
