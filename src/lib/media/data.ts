import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { Article, ArticleList, ListFilters, MediaCategory, MediaType } from './types';

/* Repli si l'API est injoignable (build en CI) : contenu vide mis en cache quelques secondes seulement. */
const EMPTY: ArticleList = { items: [], total: 0, page: 1, perPage: 12, pages: 1 };

export async function listArticles(filters: ListFilters): Promise<ArticleList> {
  'use cache';
  cacheTag('media-articles');
  try {
    const r = await serverGet<ArticleList>('/api/media/articles', { query: { perPage: 12, ...filters } });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (isInvalidQuery(err)) {
      cacheLife('minutes');
      return EMPTY;
    }
    if (!isApiUnavailable(err)) throw err;
    cacheLife(OUTAGE_LIFE);
    return { ...EMPTY, unavailable: true };
  }
}

export async function getArticle(type: MediaType, slug: string): Promise<Article | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`media-article-${slug}`);
  try {
    return await serverGet<Article>(`/api/media/articles/${type}/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404 || (err as { status?: number }).status === 400) return null;
    throw err;
  }
}

export async function getCategories(): Promise<MediaCategory[]> {
  'use cache';
  cacheTag('media-categories');
  try {
    const r = await serverGet<{ items: MediaCategory[] }>('/api/media/categories');
    cacheLife('minutes');
    return r.items;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return [];
  }
}

export async function getCategory(slug: string): Promise<MediaCategory | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`media-category-${slug}`, 'media-categories');
  try {
    return await serverGet<MediaCategory>(`/api/media/categories/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404 || (err as { status?: number }).status === 400) return null;
    throw err;
  }
}

