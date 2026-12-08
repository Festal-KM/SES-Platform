import { t } from '@ses/i18n';
import { formatThousands } from '../format/number';

export function pageNumbers(current: number, last: number): readonly (number | null)[] {
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1);

  const nearby = Array.from({ length: 5 }, (_, index) => Math.min(last - 1, Math.max(2, current - 2 + index)));
  const values = [...new Set([1, last, ...nearby])].sort((a, b) => a - b);
  return values.flatMap((value, index) => index > 0 && value - values[index - 1]! > 1 ? [null, value] : [value]);
}

export function numberedListPagination(
  { page, limit, total, displayed }: { page: number; limit: number; total: number; displayed: number },
  href: (page: number, limit?: number) => string,
) {
  const last = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, last);
  const from = displayed === 0 ? 0 : (current - 1) * limit + 1;
  const to = displayed === 0 ? 0 : Math.min(total, from + displayed - 1);

  return {
    current,
    last,
    limit,
    range: t('projects.list.pagination.range')
      .replace('{total}', formatThousands(total))
      .replace('{from}', formatThousands(from))
      .replace('{to}', formatThousands(to)),
    sizeLabel: t('projects.list.pagination.size'),
    sizes: [...new Set([25, 50, 100, limit])].sort((a, b) => a - b).map((value) => ({
      value,
      label: t('projects.list.pagination.sizeValue').replace('{count}', String(value)),
      href: href(1, value),
    })),
    pages: pageNumbers(current, last).map((value) => value === null ? null : { value, href: href(value) }),
    first: current > 1 ? href(1) : null,
    previous: current > 1 ? href(current - 1) : null,
    next: current < last ? href(current + 1) : null,
    final: current < last ? href(last) : null,
    labels: {
      nav: t('projects.list.pagination.nav'),
      first: t('projects.list.pagination.first'),
      previous: t('projects.list.pagination.previous'),
      next: t('projects.list.nextPage'),
      last: t('projects.list.pagination.last'),
      page: t('projects.list.pagination.page'),
      ellipsis: t('projects.list.pagination.ellipsis'),
    },
    loading: t('projects.list.pagination.loading'),
    failed: t('projects.list.pagination.failed'),
  };
}

export type NumberedListPaginationModel = ReturnType<typeof numberedListPagination>;
