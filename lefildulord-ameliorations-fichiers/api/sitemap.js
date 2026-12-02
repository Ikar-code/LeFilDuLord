import { getSupabase, esc, SITE_URL } from './_lib.js';

const PAGES_FIXES = ['/', '/a-propos', '/politique-de-confidentialite'];

export default async function handler(req, res) {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('articles')
      .select('id,date_publication')
      .eq('statut', 'published')
      .order('date_publication', { ascending: false })
      .limit(5000);
    if (error) throw error;

    const urls = [
      ...PAGES_FIXES.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`),
      ...(data || []).map((a) => {
        const date = a.date_publication ? new Date(a.date_publication).toISOString() : null;
        return `  <url><loc>${SITE_URL}/article/${esc(a.id)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
      }),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    res.status(200).send(xml);
  } catch (e) {
    res.status(500).send('Erreur lors de la génération du sitemap');
  }
}
