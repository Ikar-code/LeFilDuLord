import { Link, useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../../utils/supabase/client";
import { CATEGORIES_CYBER, labelCategorie } from "../categories";

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHome = location.pathname === "/";
  const categorieActive = new URLSearchParams(location.search).get("categorie");

  useEffect(() => {
    async function fetchCategories() {
      const { data, error } = await supabase
        .from("articles")
        .select("categorie")
        .eq("statut", "published")
        .not("categorie", "is", null);
      if (!error && data) {
        // Seules les catégories cybersécurité ayant au moins un article sont affichées, dans l'ordre éditorial.
        const presentes = new Set(data.map((d) => d.categorie as string));
        setCategories(CATEGORIES_CYBER.map((c) => c.slug).filter((slug) => presentes.has(slug)));
      }
    }
    fetchCategories();
  }, []);

  // Sync la barre de recherche avec l'URL au chargement / navigation
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get("q") || "");
  }, [location.search]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (debounce.current) clearTimeout(debounce.current);
    const q = search.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : "/");
  }

  // Recherche en direct, avec un délai pour ne pas ajouter une entrée d'historique à chaque lettre.
  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setSearch(val);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const q = val.trim();
      navigate(q ? `/?q=${encodeURIComponent(q)}` : "/", { replace: true });
    }, 300);
  }

  useEffect(() => () => { if (debounce.current) clearTimeout(debounce.current); }, []);

  return (
    <header className="bg-card border-b border-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between py-1 border-b border-border text-xs text-muted-foreground">
          <span style={{ fontFamily: "var(--font-body)" }}>
            Publication automatisée par IA · Groupe Fairy Lord
          </span>
          <Link
            to={isAdmin ? "/" : "/admin"}
            className="hover:text-accent transition-colors duration-150"
            style={{ fontFamily: "var(--font-body)" }}
          >
            {isAdmin ? "← Retour au site" : "Dashboard admin"}
          </Link>
        </div>

        <div className="py-5 text-center border-b border-border">
          <Link to="/" className="inline-block" onClick={() => setSearch("")}>
            {/* Un seul <h1> par page : celui du logo n'existe que sur l'accueil. */}
            <p
              role={isHome ? "heading" : undefined}
              aria-level={isHome ? 1 : undefined}
              className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Le Fil du Lord
            </p>
            <p
              className="text-xs tracking-[0.2em] uppercase text-muted-foreground mt-1"
              style={{ fontFamily: "var(--font-body)" }}
            >
              La cybersécurité vue par l'intelligence artificielle
            </p>
          </Link>
        </div>

        {/* Barre de recherche */}
        <div className="py-3 border-b border-border">
          <form onSubmit={handleSearchSubmit} className="relative">
            <label htmlFor="recherche" className="sr-only">Rechercher un article</label>
            <input
              id="recherche"
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Rechercher un article, un mot clé…"
              className="w-full bg-background border border-border rounded-md px-4 py-2 pr-10 text-sm [&::-webkit-search-cancel-button]:hidden text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent transition-colors"
              style={{ fontFamily: "var(--font-body)" }}
            />
            {search ? (
              <button
                type="button"
                onClick={() => { setSearch(""); navigate("/"); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Effacer la recherche"
              >
                ✕
              </button>
            ) : (
              <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                🔍
              </span>
            )}
          </form>
        </div>

        {/* Navigation par catégorie */}
        <nav aria-label="Rubriques" className="flex items-center gap-6 py-2 overflow-x-auto">
          <Link
            to="/"
            onClick={() => setSearch("")}
            aria-current={isHome && !categorieActive ? "page" : undefined}
            className="text-xs font-medium text-muted-foreground hover:text-accent transition-colors whitespace-nowrap aria-[current=page]:text-foreground"
            style={{ fontFamily: "var(--font-body)" }}
          >
            Tout
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              to={`/?categorie=${encodeURIComponent(cat)}`}
              onClick={() => setSearch("")}
              aria-current={categorieActive === cat ? "page" : undefined}
              className="text-xs font-medium text-muted-foreground hover:text-accent transition-colors whitespace-nowrap aria-[current=page]:text-foreground"
              style={{ fontFamily: "var(--font-body)" }}
            >
              {labelCategorie(cat)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
