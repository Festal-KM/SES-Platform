'use server';

import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { updatePartnerDirectoryEntry } from '../../../../lib/partner-companies/directory';
import { partnerCompanyParamsSchema } from '../../../../lib/partner-companies/schemas';

const preferencesSchema = z.object({
  status: z.enum(['public', 'private']),
  billingEmail: z.string().trim().max(254).pipe(z.union([z.literal(''), z.string().email()])),
});

export async function savePartnerDirectoryPreferences(id: string, form: FormData) {
  const outcome = await resolveTenantCtxOutcome();
  const target = partnerCompanyParamsSchema.safeParse({ id });
  const preferences = preferencesSchema.safeParse({
    status: form.get('status'),
    billingEmail: form.get('billingEmail'),
  });
  if (!('ctx' in outcome) || !target.success || !preferences.success) notFound();

  const { status, billingEmail } = preferences.data;
  const updated = await updatePartnerDirectoryEntry(outcome.ctx, target.data.id, {
    externalContentVisible: status === 'public',
    billingEmail: billingEmail || null,
  });
  if (!updated) notFound();

  revalidatePath('/partners');
  revalidatePath(`/partners/${target.data.id}`);
}
