import { useEffect } from "react";
import { texteBrut } from "./texte";

export const SITE_URL = "https://lefildulord.vercel.app";
export const SITE_NAME = "Le Fil du Lord";
export const DEFAULT_DESCRIPTION =
  "Le Fil du Lord : l'actualité cybersécurité (vulnérabilités, cyberattaques, fuites de données, arnaques) rédigée et vérifiée par intelligence artificielle, avec un regard sur La Réunion.";

interface SeoOptions {
  title: string;
  description?: string;
  /** Chemin canonique, par exemple "/article/123". */
  path?: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

function setMeta(attr: "name" | "property", key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (content === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(data: Record<string, unknown> | null) {
  const id = "seo-jsonld";
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!data) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.id = id;
    el.type = "application/ld+json";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/** Texte brut court, adapté à une meta description. */
export function extrait(contenu: string, max = 155): string {
  const propre = texteBrut(contenu);
  return propre.length > max ? propre.slice(0, max - 1).trimEnd() + "…" : propre;
}

/** Met à jour le titre, la meta description, Open Graph, Twitter, canonical et JSON-LD de la page courante. */
export function useSeo({ title, description, path, image, type = "website", noindex = false, jsonLd = null }: SeoOptions) {
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const fullTitle = title === SITE_NAME ? SITE_NAME : `${title} | ${SITE_NAME}`;
    const desc = description || DEFAULT_DESCRIPTION;
    const url = SITE_URL + (path ?? window.location.pathname);

    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");
    setCanonical(url);

    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:locale", "fr_FR");
    setMeta("property", "og:type", type);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image || null);

    setMeta("name", "twitter:card", image ? "summary_large_image" : "summary");
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", desc);
    setMeta("name", "twitter:image", image || null);

    setJsonLd(jsonLdKey ? JSON.parse(jsonLdKey) : null);
  }, [title, description, path, image, type, noindex, jsonLdKey]);
}
