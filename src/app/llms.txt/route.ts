import { llmsTxt, TEXT_HEADERS } from '@/lib/seo/llms';

/** Résumé du site pour les assistants IA (format llmstxt.org). */
export function GET() {
  return new Response(llmsTxt(), { headers: TEXT_HEADERS });
}
