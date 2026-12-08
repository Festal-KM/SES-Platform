export const PARTNER_DIRECTORY_DEFAULT_LIMIT = 25;

export function partnerDirectoryHref(query: string, page: number, limit: number) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  if (limit !== PARTNER_DIRECTORY_DEFAULT_LIMIT) params.set('limit', String(limit));
  const search = params.toString();
  return search ? `/partners?${search}` : '/partners';
}
