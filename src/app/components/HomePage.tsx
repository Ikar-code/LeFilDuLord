import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { supabase } from "../../../utils/supabase/client";
import { labelCategorie } from "../categories";
import { PageWithRails } from "./SideRails";
import { useSeo } from "../lib/seo";
import { chapeauDe, formatDate, tempsLecture } from "../lib/texte";

interface Article {
  id: string;
  titre: string;
  contenu: string;
  chapeau?: string | null;
  date_publication: string;
  statut: string;
  score: number;
  categorie?: string;
  image_url?: string | null;
}

const PAGE_SIZE = 12;
const font = { fontFamily: "var(--font-body)" } as const;
const fontTitre = { fontFamily: "var(--font-display)" } as const;

function Rubrique({ categorie }: { categorie?: string }) {
  if (!categorie) return null;
  return (
    <span className="inline-block self-start text-[11px] font-semibold tracking-widest uppercase text-accent" style={font}>
      {labelCategorie(categorie)}
    </span>
  );
}

export function HomePage() {
  const [searchParams] = useSearchParams();
  const categorieFiltre = searchParams.get("categorie");
  const recherche = searchParams.get("q")?.trim() || "";

  const [articlesFiltres, setArticles] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: categorieFiltre ? labelCategorie(categorieFiltre) : "Le Fil du Lord",
    description: categorieFiltre
      ? `Les dernières actualités cybersécurité dans la rubrique « ${labelCategorie(categorieFiltre)} », vérifiées et rédigées par IA.`
      : undefined,
    path: categorieFiltre ? `/?categorie=${encodeURIComponent(categorieFiltre)}` : "/",
    noindex: !!recherche,
  });

  // Une page d'articles à partir de l'index `from`. La recherche et le filtre se font côté base.
  // select("*") : fonctionne que la colonne `chapeau` existe déjà ou non.
  const chargerPage = useCallback(
    async (from: number) => {
      let query = supabase
        .from("articles")
        .select("*", { count: "exact" })
        .eq("statut", "published")
        .order("date_publication", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (categorieFiltre) query = query.eq("categorie", categorieFiltre);
      if (recherche) {
        // Retire les caractères qui ont un sens dans la syntaxe des filtres PostgREST.
        const motif = recherche.replace(/[,()%*\\:]/g, " ").replace(/\s+/g, " ").trim();
        if (motif) query = query.or(`titre.ilike.%${motif}%,contenu.ilike.%${motif}%,categorie.ilike.%${motif}%`);
      }

      const { data, error, count } = await query;
      if (error) throw new Error(error.message);
      return { data: (data || []) as Article[], count: count ?? 0 };
    },
    [categorieFiltre, recherche]
  );

  useEffect(() => {
    let annule = false;
    setError(null);
    setLoading(true);
    chargerPage(0)
      .then(({ data, count }) => {
        if (annule) return;
        setArticles(data);
        setTotal(count);
      })
      .catch((e: any) => {
        if (annule) return;
        console.error("Error loading articles:", e);
        setError(e.message);
      })
      .finally(() => {
        if (!annule) setLoading(false);
      });
    return () => {
      annule = true;
    };
  }, [chargerPage]);

  async function voirPlus() {
    setLoadingMore(true);
    try {
      const { data, count } = await chargerPage(articlesFiltres.length);
      setArticles((prev) => [...prev, ...data.filter((a) => !prev.some((p) => p.id === a.id))]);
      setTotal(count);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading && articlesFiltres.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="inline-flex flex-col items-center gap-3" role="status">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground" style={font}>
            Chargement des articles…
          </span>
        </div>
      </div>
    );
  }

  if (error && articlesFiltres.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-accent text-sm" style={font}>
          Impossible de charger les articles : {error}
        </p>
      </div>
    );
  }

  const [featured, ...rest] = articlesFiltres;

  return (
    <PageWithRails>
      <main className="py-8">
        {(recherche || categorieFiltre) && (
          <div className="mb-6">
            <span className="text-sm text-muted-foreground" style={font}>
              {recherche
                ? `${total} résultat${total !== 1 ? "s" : ""} pour « ${recherche} »`
                : `Articles dans la catégorie « ${labelCategorie(categorieFiltre)} »`}
            </span>
          </div>
        )}

        {featured && (
          <article className="mb-10 pb-10 border-b border-border">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-10">
              <div className="md:col-span-3 flex flex-col gap-3 order-2 md:order-1">
                <Rubrique categorie={featured.categorie} />
                <Link to={`/article/${featured.id}`} className="group block">
                  <h2
                    className="text-3xl sm:text-4xl font-bold leading-[1.15] tracking-tight text-foreground text-balance group-hover:text-accent transition-colors duration-200"
                    style={fontTitre}
                  >
                    {featured.titre}
                  </h2>
                </Link>
                <p className="text-base sm:text-lg leading-relaxed text-foreground/80" style={font}>
                  {chapeauDe(featured, 300)}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground" style={font}>
                  <time dateTime={featured.date_publication}>{formatDate(featured.date_publication)}</time>
                  <span aria-hidden="true">·</span>
                  <span>{tempsLecture(featured.contenu)} min de lecture</span>
                  <Link
                    to={`/article/${featured.id}`}
                    className="ml-auto font-semibold text-accent hover:underline underline-offset-2"
                  >
                    Lire l'article →
                  </Link>
                </div>
              </div>
              <div className="md:col-span-2 order-1 md:order-2">
                <Link to={`/article/${featured.id}`} tabIndex={-1} aria-hidden="true" className="block">
                  {featured.image_url ? (
                    <div className="w-full aspect-[4/3] rounded-sm overflow-hidden bg-secondary">
                      <img
                        src={featured.image_url}
                        alt=""
                        width={800}
                        height={600}
                        className="w-full h-full object-cover"
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                      />
                    </div>
                  ) : (
                    <div className="w-full aspect-[4/3] rounded-sm bg-secondary border border-border" />
                  )}
                </Link>
              </div>
            </div>
          </article>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
          {rest.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
          {/* Complète la dernière ligne pour ne pas laisser apparaître le fond gris de la grille */}
          {Array.from({ length: (2 - (rest.length % 2)) % 2 }).map((_, i) => (
            <div key={`fill2-${i}`} className="hidden sm:block lg:hidden bg-background" />
          ))}
          {Array.from({ length: (3 - (rest.length % 3)) % 3 }).map((_, i) => (
            <div key={`fill3-${i}`} className="hidden lg:block bg-background" />
          ))}
        </div>

        {articlesFiltres.length < total && (
          <div className="text-center mt-8">
            <button
              type="button"
              onClick={voirPlus}
              disabled={loadingMore}
              className="text-sm font-medium border border-border rounded-sm px-5 py-2 hover:bg-secondary transition-colors disabled:opacity-60"
              style={font}
            >
              {loadingMore ? "Chargement…" : "Voir plus d'articles"}
            </button>
          </div>
        )}

        {articlesFiltres.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-sm" style={font}>
              {recherche
                ? `Aucun article trouvé pour « ${recherche} ».`
                : categorieFiltre
                ? `Aucun article publié dans la catégorie « ${labelCategorie(categorieFiltre)} » pour le moment.`
                : "Aucun article publié pour le moment."}
            </p>
          </div>
        )}
      </main>
    </PageWithRails>
  );
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="bg-card flex flex-col hover:bg-secondary/50 transition-colors duration-150">
      {article.image_url && (
        <Link to={`/article/${article.id}`} tabIndex={-1} aria-hidden="true" className="block w-full aspect-[16/9] overflow-hidden bg-secondary">
          <img
            src={article.image_url}
            alt=""
            width={640}
            height={360}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </Link>
      )}
      <div className="p-5 flex flex-col gap-3 flex-1">
        <Rubrique categorie={article.categorie} />
        <Link to={`/article/${article.id}`} className="group flex-1">
          <h3
            className="text-lg font-bold leading-snug text-foreground group-hover:text-accent transition-colors duration-200 mb-2"
            style={fontTitre}
          >
            {article.titre}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3" style={font}>
            {chapeauDe(article, 220)}
          </p>
        </Link>
        <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-muted-foreground" style={font}>
          <time dateTime={article.date_publication}>{formatDate(article.date_publication)}</time>
          <span>{tempsLecture(article.contenu)} min</span>
        </div>
      </div>
    </article>
  );
}
