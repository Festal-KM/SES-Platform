'use server';

import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { partnerDetailPreferencesSchema } from '../../../../lib/partner-companies/detail-preferences';
import { canManagePartnerDirectory, updatePartnerDirectoryEntry } from '../../../../lib/partner-companies/directory';
import { partnerCompanyParamsSchema } from '../../../../lib/partner-companies/schemas';

export async function savePartnerDirectoryPreferences(
  id: string,
  _previous: 'saved' | 'invalid' | null,
  form: FormData,
): Promise<'saved' | 'invalid'> {
  const outcome = await resolveTenantCtxOutcome();
  const target = partnerCompanyParamsSchema.safeParse({ id });
  if (!('ctx' in outcome) || !target.success || !canManagePartnerDirectory(outcome.ctx, 'status')) notFound();

  const preferences = partnerDetailPreferencesSchema.safeParse(Object.fromEntries(form));
  if (!preferences.success) return 'invalid';
  if (!await updatePartnerDirectoryEntry(outcome.ctx, target.data.id, preferences.data)) notFound();

  revalidatePath('/partners');
  revalidatePath(`/partners/${target.data.id}`);
  return 'saved';
}
