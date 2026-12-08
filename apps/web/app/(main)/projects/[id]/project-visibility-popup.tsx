import { PublicationPopup } from '../../_shared/publication-popup';
import type { ProjectVisibilityChoice } from '../../../../lib/projects/visibility';

export function ProjectVisibilityPopup({ projectId, choices }: {
  readonly projectId: string;
  readonly choices: readonly ProjectVisibilityChoice[];
}) {
  return <PublicationPopup resource="projects" id={projectId}
    choices={choices.map(({ partnerCompanyId, name, publishedOn }) => ({
      partnerCompanyId, name, published: publishedOn !== null,
    }))} />;
}
