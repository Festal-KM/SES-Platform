import type { ComponentProps, ReactNode } from 'react';
import {
  Card,
  PageBody,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@ses/ui';

type PartnerListPreviewProps = {
  readonly heading: ReactNode;
  readonly title: string;
  readonly columns: readonly string[];
  readonly widthClass: ComponentProps<typeof PageBody>['widthClass'];
  readonly empty: ReactNode;
};

// 公開範囲の決定前に、一覧の構成を確かめられるようにする（Issue #102）。
export function PartnerListPreview({ heading, title, columns, widthClass, empty }: PartnerListPreviewProps) {
  return (
    <main className="py-6">
      <PageBody widthClass={widthClass}>
        {heading}
        <Card className="overflow-hidden">
          <Table
            aria-label={title}
            className="[&_thead]:bg-bg"
            containerClassName="rounded-none border-x-0"
          >
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column} scope="col">{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell colSpan={columns.length}>
                  {empty}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>
      </PageBody>
    </main>
  );
}
