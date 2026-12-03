import { Link, useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { Moon, Search, Sun, X } from "lucide-react";
import { supabase } from "../../utils/supabase/client";
import { CATEGORIES_CYBER, labelCategorie } from "../categories";

const font = { fontFamily: "var(--font-body)" } as const;

// Thème clair / sombre : classe "dark" sur <html>, choix mémorisé (le script d'index.html
// l'applique avant l'affichage pour éviter un flash).
function useTheme() {
  const [sombre, setSombre] = useState(false);

  useEffect(() => {
    setSombre(document.documentElement.classList.contains("dark"));
  }, []);

  function basculer() {
    const suivant = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", suivant);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", suivant ? "#14110D" : "#F7F5F0");
    try {
      localStorage.setItem("theme", suivant ? "dark" : "light");
    } catch {
      /* stockage indisponible : le choix vaut pour cette visite seulement */
    }
    setSombre(suivant);
  }

  return { sombre, basculer };
}

const lienNav =
  "text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap py-2 border-b-2 border-transparent aria-[current=page]:text-foreground aria-[current=page]:border-accent";

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHome = location.pathname === "/";
  const categorieActive = new URLSearchParams(location.search).get("categorie");
  const { sombre, basculer } = useTheme();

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
        <div className="flex items-center justify-between py-1.5 border-b border-border text-xs text-muted-foreground">
          <span style={font}>Publication automatisée par IA · Groupe Fairy Lord</span>
          <div className="flex items-center gap-4">
            <Link
              to={isAdmin ? "/" : "/admin"}
              className="hover:text-accent transition-colors duration-150"
              style={font}
            >
              {isAdmin ? "← Retour au site" : "Dashboard admin"}
            </Link>
            <button
              type="button"
              onClick={basculer}
              aria-label={sombre ? "Passer au thème clair" : "Passer au thème sombre"}
              title={sombre ? "Thème clair" : "Thème sombre"}
              className="inline-flex items-center justify-center w-7 h-7 rounded-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              {sombre ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="py-6 text-center border-b border-border">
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
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mt-1.5" style={font}>
              La cybersécurité vue par l'intelligence artificielle
            </p>
          </Link>
        </div>

        {/* Rubriques et recherche sur une seule ligne dès la taille tablette */}
        <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-6 py-1">
          <nav aria-label="Rubriques" className="flex items-center gap-5 overflow-x-auto md:flex-1 min-w-0 -mb-px">
            <Link
              to="/"
              onClick={() => setSearch("")}
              aria-current={isHome && !categorieActive && !search ? "page" : undefined}
              className={lienNav}
              style={font}
            >
              Tout
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/?categorie=${encodeURIComponent(cat)}`}
                onClick={() => setSearch("")}
                aria-current={categorieActive === cat ? "page" : undefined}
                className={lienNav}
                style={font}
              >
                {labelCategorie(cat)}
              </Link>
            ))}
          </nav>

          <form onSubmit={handleSearchSubmit} role="search" className="relative md:w-56 shrink-0 pb-2 md:pb-0">
            <label htmlFor="recherche" className="sr-only">
              Rechercher un article
            </label>
            <Search
              size={15}
              aria-hidden="true"
              className="absolute left-3 top-[calc(50%-4px)] md:top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              id="recherche"
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Rechercher…"
              className="w-full bg-background border border-border rounded-md pl-9 pr-8 py-1.5 text-sm [&::-webkit-search-cancel-button]:hidden text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent transition-colors"
              style={font}
            />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(""); navigate("/"); }}
                className="absolute right-2.5 top-[calc(50%-4px)] md:top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Effacer la recherche"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </form>
        </div>
      </div>
    </header>
  );
}
