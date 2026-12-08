import { numberedListPagination } from '../api/numbered-list-pagination';
import { projectListHref, type ProjectHideableColumnId, type ProjectPanelTab } from './list-rows';
import type { ProjectListQuery } from './schemas';

export function projectPageHref(query: ProjectListQuery, page: number, hidden: readonly ProjectHideableColumnId[] = [], tab: ProjectPanelTab = 'BASIC'): string {
  return projectListHref({...query,cursor:undefined,page:page > 1 ? page : undefined},null,hidden,null,tab);
}

export { pageNumbers } from '../api/numbered-list-pagination';

export function projectPagination(query: ProjectListQuery, total: number, displayed: number, hidden: readonly ProjectHideableColumnId[] = [], tab: ProjectPanelTab = 'BASIC') {
  return numberedListPagination({page:query.page ?? 1,limit:query.limit,total,displayed},
    (page, limit = query.limit) => projectPageHref({...query,limit},page,hidden,tab));
}
export type ProjectPaginationModel = ReturnType<typeof projectPagination>;
