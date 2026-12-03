// Utilitaires partagés par les fonctions serverless Vercel (sitemap, RSS).
import { createClient } from '@supabase/supabase-js';

export const SITE_URL = 'https://lefildulord.vercel.app';

export function getSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Variables Supabase manquantes (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  return createClient(url, key, { auth: { persistSession: false } });
}

export function esc(valeur) {
  return String(valeur ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function extrait(contenu, max = 280) {
  // Retire les intertitres ("## ...") et les marqueurs de puces avant de couper.
  const propre = String(contenu ?? '')
    .replace(/^\s*#{2,}\s+.*$/gm, ' ')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  return propre.length > max ? propre.slice(0, max - 1).trimEnd() + '…' : propre;
}
