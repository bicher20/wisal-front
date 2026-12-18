import { llmsFullTxt, TEXT_HEADERS } from '@/lib/seo/llms';

/** Version détaillée pour les assistants IA : rubriques, derniers guides, pages par section. */
export async function GET() {
  return new Response(await llmsFullTxt(), { headers: TEXT_HEADERS });
}
