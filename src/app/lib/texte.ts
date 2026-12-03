// Helpers de texte partagés par l'accueil, la page article et les bandes latérales.

export interface ArticleTexte {
  contenu: string;
  chapeau?: string | null;
}

export type Bloc =
  | { type: "titre"; texte: string }
  | { type: "liste"; items: string[] }
  | { type: "paragraphe"; texte: string };

/** Découpe le contenu : paragraphes, intertitres ("## ...") et puces ("- ..."). */
export function parseContenu(contenu: string): Bloc[] {
  const blocs: Bloc[] = [];
  let puces: string[] = [];
  let lignes: string[] = [];

  const fermerListe = () => {
    if (puces.length) {
      blocs.push({ type: "liste", items: puces });
      puces = [];
    }
  };
  const fermerParagraphe = () => {
    if (lignes.length) {
      blocs.push({ type: "paragraphe", texte: lignes.join(" ") });
      lignes = [];
    }
  };

  for (const bloc of contenu.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    // Les lignes d'un même bloc (saut de ligne simple) restent dans le même paragraphe.
    for (const brute of bloc.split("\n")) {
      const ligne = brute.trim();
      if (!ligne) continue;
      const titre = ligne.match(/^#{2,}\s+(.+)$/);
      const puce = ligne.match(/^[-•*]\s+(.+)$/);
      if (titre) {
        fermerParagraphe();
        fermerListe();
        blocs.push({ type: "titre", texte: titre[1].replace(/[.:]+$/, "").trim() });
      } else if (puce) {
        fermerParagraphe();
        puces.push(puce[1].trim());
      } else {
        fermerListe();
        lignes.push(ligne);
      }
    }
    fermerParagraphe();
    fermerListe();
  }
  return blocs;
}

/** Texte brut sans marqueurs d'intertitres ni de puces (pour extraits, SEO, comptage). */
export function texteBrut(contenu: string): string {
  return contenu
    .replace(/^\s*#{2,}\s+.*$/gm, " ")
    .replace(/^\s*[-•*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Coupe à la fin de la dernière phrase complète qui tient dans `max` caractères. */
export function coupeAuxPhrases(texte: string, max: number): string {
  if (texte.length <= max) return texte;
  const fenetre = texte.slice(0, max);
  const fin = Math.max(
    fenetre.lastIndexOf(". "),
    fenetre.lastIndexOf("! "),
    fenetre.lastIndexOf("? ")
  );
  // Une phrase complète d'au moins ~60 caractères vaut mieux qu'une coupe au milieu d'une phrase.
  if (fin >= Math.min(60, max * 0.45)) return fenetre.slice(0, fin + 1);
  // Aucune frontière de phrase : coupe au dernier mot, avec des points de suspension.
  const espace = fenetre.lastIndexOf(" ");
  return fenetre.slice(0, espace > 0 ? espace : max).replace(/[,;:\s-]+$/, "") + "…";
}

/** Chapeau à afficher : celui de la pipeline, sinon les premières phrases complètes de l'article. */
export function chapeauDe(article: ArticleTexte, max = 260): string {
  const propre = (article.chapeau ?? "").trim();
  if (propre) return propre;

  // On saute les intertitres : le début du texte est l'introduction.
  const intro = texteBrut(article.contenu.split(/\n{2,}/).filter((b) => !/^\s*#{2,}\s/.test(b)).join("\n\n"));
  return coupeAuxPhrases(intro, max);
}

/** Temps de lecture estimé, en minutes (au moins 1). */
export function tempsLecture(contenu: string): number {
  const mots = texteBrut(contenu).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(mots / 220));
}

export function formatDateLongue(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso)
  );
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function formatCourt(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(iso));
}

/** Nom de domaine lisible d'une URL (pour afficher les sources). */
export function domaine(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
