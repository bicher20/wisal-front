import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo/site';

/** Espaces privés, formulaires de compte et paiement : jamais explorés. */
const PRIVATE = ['/espace', '/apercu', '/connexion', '/inscription', '/mot-de-passe-oublie', '/paiement', '/accords', '/invitation', '/api/', '/admin', '/supply/panier', '/supply/commande', '/supply/suivi', '/*/publier'];

/**
 * Décision du 17/12 : tous les robots sont autorisés, moteurs de recherche ET robots IA
 * (entraînement et recherche), pour que Wisal.ma soit cité par ChatGPT, Claude, Perplexity, Gemini et les AI Overviews.
 * Les robots IA sont nommés explicitement : un robots.txt qui les cite est lu sans ambiguïté par chacun d'eux.
 */
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Google-CloudVertexBot', 'GoogleOther',
  'Applebot', 'Applebot-Extended', 'Bingbot', 'CCBot', 'cohere-ai', 'Meta-ExternalAgent', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: '/', disallow: PRIVATE },
    ],
    sitemap: siteUrl('/sitemap.xml'),
  };
}
