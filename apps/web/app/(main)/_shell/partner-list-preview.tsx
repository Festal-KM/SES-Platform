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
import { PageHeading } from './page-heading';

type PartnerListPreviewProps = {
  readonly trail: ComponentProps<typeof PageHeading>['trail'];
  readonly title: string;
  readonly columns: readonly string[];
  readonly testIdPrefix: string;
  readonly empty: ReactNode;
};

// 公開範囲の決定前に、一覧の構成を確かめられるようにする（Issue #102）。
export function PartnerListPreview({ trail, title, columns, testIdPrefix, empty }: PartnerListPreviewProps) {
  return (
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={trail} title={title} />
        <Card className="overflow-hidden">
          <Table
            aria-label={title}
            className="[&_thead]:bg-bg"
            containerClassName="rounded-none border-x-0"
            data-testid={`${testIdPrefix}table`}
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
