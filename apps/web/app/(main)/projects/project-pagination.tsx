import type { ProjectPaginationModel } from '../../../lib/projects/pagination';
import { ListPagination } from '../_shared/list-pagination';

export function ProjectPagination({ model }: { readonly model: ProjectPaginationModel }) {
  return <ListPagination model={model} kind="project" />;
}
