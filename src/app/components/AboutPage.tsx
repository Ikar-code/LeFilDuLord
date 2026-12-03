import { Link } from "react-router";
import { useSeo } from "../lib/seo";
import { CATEGORIES_CYBER } from "../categories";

export function AboutPage() {
  useSeo({
    title: "À propos",
    description:
      "Comment Le Fil du Lord produit ses articles : sources, vérification par IA, contrôle qualité, limites et comment signaler une erreur.",
    path: "/a-propos",
  });

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-foreground mb-6" style={{ fontFamily: "var(--font-display)" }}>
        À propos du Fil du Lord
      </h1>

      <div className="space-y-8 text-sm text-foreground leading-relaxed" style={{ fontFamily: "var(--font-body)" }}>
        <section>
          <h2 className="text-lg font-semibold mb-2">Un média automatisé</h2>
          <p>
            Le Fil du Lord est un média d'actualité cybersécurité en français, avec un regard particulier sur La Réunion.
            Il s'agit d'une expérience : tous les articles sont rédigés par des agents d'intelligence artificielle, sans
            relecture humaine avant publication.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Comment un article est produit</h2>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>Collecte de sujets depuis des flux RSS et des sites spécialisés en cybersécurité.</li>
            <li>Vérification du sujet (dates, organisations concernées, disponibilité des sources) par un premier modèle d'IA.</li>
            <li>Contrôle anti-doublons pour ne pas publier deux fois la même actualité.</li>
            <li>Rédaction de l'article par un second modèle d'IA, à partir du texte de la source qu'il reformule et cite.</li>
            <li>Évaluation par un troisième modèle, qui attribue un score de qualité. Sous le seuil de 7/10, l'article est refusé.</li>
            <li>Publication automatique, avec les sources consultées affichées sous l'article.</li>
          </ol>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Le contrôle qualité</h2>
          <p>
            Chaque article est noté en interne par une IA (fidélité au dossier vérifié, structure, clarté, respect de la
            ligne éditoriale), et n'est publié qu'au-dessus d'un seuil. Cette note n'est pas affichée : elle est calculée
            par une IA et ne garantit pas l'exactitude. Seules les sources, listées sous chaque article, permettent de
            vérifier. En cas d'erreur, fiez-vous à elles.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Ligne éditoriale</h2>
          <p className="mb-2">
            Angle informatif et défensif : qui est touché, quel est le risque, comment se protéger. Aucun détail
            opérationnel permettant de reproduire une attaque n'est publié.
          </p>
          <p>Rubriques : {CATEGORIES_CYBER.map((c) => c.label).join(", ")}.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Limites et erreurs</h2>
          <p>
            Les modèles d'IA peuvent se tromper, mal interpréter une source ou omettre un contexte important. Avant toute
            décision, consultez les sources citées sous chaque article.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Signaler une erreur, nous contacter</h2>
          <p>
            Une erreur, une demande de correction ou de retrait ? Écrivez-nous à{" "}
            <a href="mailto:lucanime0@gmail.com" className="text-accent hover:underline">
              lucanime0@gmail.com
            </a>
            . Nous corrigeons ou retirons rapidement les contenus signalés.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold mb-2">Suivre le Fil du Lord</h2>
          <p>
            <a href="/rss.xml" className="text-accent hover:underline">Flux RSS</a>
            {" · "}
            <Link to="/politique-de-confidentialite" className="text-accent hover:underline">
              Politique de confidentialité
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
