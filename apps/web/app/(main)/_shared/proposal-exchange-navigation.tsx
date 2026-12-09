import Link from 'next/link';
import { t, type MessageKey } from '@ses/i18n';
import { SECONDARY_LINK_CLASSES, SectionNav } from '@ses/ui';
import { proposalExchangeSection, type NavAudience } from '../../../lib/shell/nav';

export function ProposalExchangeNavigation({
  audience,
  currentPath,
  listLabel,
  related,
}: {
  readonly audience: NavAudience;
  readonly currentPath: string;
  readonly listLabel: MessageKey;
  readonly related?: { readonly label: MessageKey; readonly href: string };
}) {
  const section = proposalExchangeSection(audience);
  const title = t(section.labelKey);
  const items = section.items.flatMap((item) =>
    item.reach.kind === 'LINK'
      ? [{ id: item.id, href: item.reach.href, label: t(item.labelKey) }]
      : [],
  );

  return (
    <>
      <SectionNav items={items} currentPath={currentPath} label={title} inPage />
      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-body font-semibold text-fg">{t(listLabel)}</h2>
        {related && (
          <Link className={SECONDARY_LINK_CLASSES} href={related.href}>{t(related.label)}</Link>
        )}
      </div>
    </>
  );
}
