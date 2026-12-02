import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { supabase } from "../../../utils/supabase/client";
import { labelCategorie } from "../categories";
import { PageWithRails } from "./SideRails";
import { useSeo } from "../lib/seo";

interface Article {
  id: string;
  titre: string;
  contenu: string;
  date_publication: string;
  statut: string;
  score: number;
  categorie?: string;
  image_url?: string | null;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

function getCategoryColor(cat?: string) {
  const map: Record<string, string> = {
    // Catégories cybersécurité
    "vulnerabilites":            "text-red-700 bg-red-50",
    "cyberattaques":             "text-orange-700 bg-orange-50",
    "ransomware-malwares":       "text-rose-700 bg-rose-50",
    "fuites-donnees":            "text-yellow-700 bg-yellow-50",
    "arnaques-phishing":         "text-pink-700 bg-pink-50",
    "ia-securite":               "text-indigo-700 bg-indigo-50",
    "reglementation":            "text-blue-700 bg-blue-50",
    "geopolitique-cyber":        "text-violet-700 bg-violet-50",
    "outils-bonnes-pratiques":   "text-green-700 bg-green-50",
    "evenements":                "text-sky-700 bg-sky-50",
    "reunion":                   "text-amber-700 bg-amber-50",
    // Anciennes catégories (articles déjà publiés)
    "gaming":                    "text-violet-700 bg-violet-50",
    "anime":                     "text-pink-700 bg-pink-50",
    "manga":                     "text-orange-700 bg-orange-50",
    "webtoon":                   "text-yellow-700 bg-yellow-50",
    "cinema":                    "text-red-700 bg-red-50",
    "streaming":                 "text-blue-700 bg-blue-50",
    "culture-internet":          "text-teal-700 bg-teal-50",
    "intelligence-artificielle": "text-indigo-700 bg-indigo-50",
    "reseaux-sociaux":           "text-sky-700 bg-sky-50",
    "esport":                    "text-green-700 bg-green-50",
  };

  return map[cat || ""] || "text-muted-foreground bg-muted";
}

function getResume(contenu: string) {
  const clean = contenu.replace(/\n/g, " ");
  return clean.length > 180 ? clean.slice(0, 180) + "…" : clean;
}

const PAGE_SIZE = 12;
const COLONNES = "id,titre,contenu,date_publication,statut,score,categorie,image_url";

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
  const chargerPage = useCallback(
    async (from: number) => {
      let query = supabase
        .from("articles")
        .select(COLONNES, { count: "exact" })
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
        <div className="inline-flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground" style={{ fontFamily: "var(--font-body)" }}>
            Chargement des articles…
          </span>
        </div>
      </div>
    );
  }

  if (error && articlesFiltres.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-accent text-sm" style={{ fontFamily: "var(--font-body)" }}>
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
          <span className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-body)" }}>
            {recherche
              ? `${total} résultat${total !== 1 ? "s" : ""} pour « ${recherche} »`
              : `Articles dans la catégorie « ${labelCategorie(categorieFiltre)} »`}
          </span>
        </div>
      )}

      {featured && (
        <article className="mb-10 pb-10 border-b border-border">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-10">
            <div className="md:col-span-3">
              {featured.categorie && (
                <span
                  className={`inline-block text-[10px] font-semibold tracking-widest uppercase px-2 py-0.5 rounded-sm mb-3 ${getCategoryColor(featured.categorie)}`}
                  style={{ fontFamily: "var(--font-body)" }}
                >
                  {labelCategorie(featured.categorie)}
                </span>
              )}
              <Link to={`/article/${featured.id}`} className="group block">
                <h2
                  className="text-3xl sm:text-4xl font-bold leading-tight text-foreground group-hover:text-accent transition-colors duration-200 mb-3"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {featured.titre}
                </h2>
              </Link>
              <p
                className="text-muted-foreground leading-relaxed mb-4 text-base"
                style={{ fontFamily: "var(--font-body)" }}
              >
                {getResume(featured.contenu)}
              </p>
              <div className="flex items-center gap-4">
                <time className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-body)" }}>
                  {formatDate(featured.date_publication)}
                </time>
                <Link
                  to={`/article/${featured.id}`}
                  className="text-xs font-semibold text-accent hover:underline underline-offset-2"
                  style={{ fontFamily: "var(--font-body)" }}
                >
                  Lire la suite →
                </Link>
              </div>
            </div>
            <div className="md:col-span-2 flex items-center justify-center">
              {featured.image_url ? (
                <div className="w-full aspect-[4/3] rounded-sm overflow-hidden relative">
                  <img
                    src={featured.image_url}
                    alt={featured.titre}
                    className="w-full h-full object-cover"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
                    <span className="text-white/90 text-xs leading-snug" style={{ fontFamily: "var(--font-body)" }}>
                      À la une · {formatDate(featured.date_publication)}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className="w-full aspect-[4/3] rounded-sm flex items-end p-4"
                  style={{ background: "linear-gradient(135deg, #1A1209 0%, #3D2B1F 100%)" }}
                >
                  <span className="text-white/60 text-xs leading-snug" style={{ fontFamily: "var(--font-body)" }}>
                    À la une · {formatDate(featured.date_publication)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </article>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border">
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
            style={{ fontFamily: "var(--font-body)" }}
          >
            {loadingMore ? "Chargement…" : "Voir plus d'articles"}
          </button>
        </div>
      )}

      {articlesFiltres.length === 0 && (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-sm" style={{ fontFamily: "var(--font-body)" }}>
            {recherche
              ? `Aucun article trouvé pour « ${recherche} ».`
              : categorieFiltre
              ? `Aucun article publié dans la catégorie « ${categorieFiltre} » pour le moment.`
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
    <article className="bg-card flex flex-col gap-3 hover:bg-secondary/40 transition-colors duration-150">
      {article.image_url && (
        <Link to={`/article/${article.id}`} className="block w-full aspect-[16/9] overflow-hidden">
          <img
            src={article.image_url}
            alt={article.titre}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </Link>
      )}
      <div className="p-5 flex flex-col gap-3 flex-1">
        {article.categorie && (
          <span
            className={`inline-block self-start text-[10px] font-semibold tracking-widest uppercase px-2 py-0.5 rounded-sm ${getCategoryColor(article.categorie)}`}
            style={{ fontFamily: "var(--font-body)" }}
          >
            {labelCategorie(article.categorie)}
          </span>
        )}
        <Link to={`/article/${article.id}`} className="group flex-1">
          <h3
            className="text-lg font-bold leading-snug text-foreground group-hover:text-accent transition-colors duration-200 mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {article.titre}
          </h3>
          <p
            className="text-sm text-muted-foreground leading-relaxed line-clamp-3"
            style={{ fontFamily: "var(--font-body)" }}
          >
            {getResume(article.contenu)}
          </p>
        </Link>
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <time className="text-xs text-muted-foreground" style={{ fontFamily: "var(--font-body)" }}>
            {formatDate(article.date_publication)}
          </time>
          <Link
            to={`/article/${article.id}`}
            className="text-xs font-semibold text-accent hover:underline underline-offset-2"
            style={{ fontFamily: "var(--font-body)" }}
          >
            Lire →
          </Link>
        </div>
      </div>
    </article>
  );
}
