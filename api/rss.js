import { getSupabase, esc, extrait, SITE_URL } from './_lib.js';

export default async function handler(req, res) {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('articles')
      .select('*') // fonctionne que la colonne `chapeau` existe déjà ou non
      .eq('statut', 'published')
      .order('date_publication', { ascending: false })
      .limit(50);
    if (error) throw error;

    const items = (data || []).map((a) => {
      const lien = `${SITE_URL}/article/${esc(a.id)}`;
      const date = a.date_publication ? new Date(a.date_publication).toUTCString() : new Date().toUTCString();
      return [
        '    <item>',
        `      <title>${esc(a.titre)}</title>`,
        `      <link>${lien}</link>`,
        `      <guid isPermaLink="true">${lien}</guid>`,
        `      <pubDate>${date}</pubDate>`,
        a.categorie ? `      <category>${esc(a.categorie)}</category>` : '',
        `      <description>${esc(a.chapeau || extrait(a.contenu))}</description>`,
        a.image_url ? `      <enclosure url="${esc(a.image_url)}" type="image/jpeg" length="0" />` : '',
        '    </item>',
      ].filter(Boolean).join('\n');
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Le Fil du Lord</title>
    <link>${SITE_URL}</link>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <description>L'actualité cybersécurité rédigée et vérifiée par intelligence artificielle, avec un regard sur La Réunion.</description>
    <language>fr-FR</language>
${items.join('\n')}
  </channel>
</rss>
`;
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=86400');
    res.status(200).send(xml);
  } catch (e) {
    res.status(500).send('Erreur lors de la génération du flux RSS');
  }
}
