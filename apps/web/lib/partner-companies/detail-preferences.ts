import { z } from 'zod';
import { PARTNER_COMPANY_NAME_MAX_LENGTH } from './schemas';

const text = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const email = z.string().trim().max(254)
  .pipe(z.union([z.literal(''), z.string().email()])).transform((value) => value || null);
const certification = z.enum(['unset', 'yes', 'no'])
  .transform((value) => value === 'unset' ? null : value === 'yes');
const contractStatus = z.enum(['signed', 'unsigned']).transform((value) => value === 'signed');
const signedOn = z.union([z.literal(''), z.string().date()])
  .transform((value) => value ? new Date(`${value}T00:00:00Z`) : null);
const documentUrl = z.string().trim().max(2048)
  .pipe(z.union([z.literal(''), z.string().url().regex(/^https?:\/\//i)]))
  .transform((value) => value || null);

export const partnerDetailPreferencesSchema = z.discriminatedUnion('section', [
  z.object({
    section: z.literal('basic'),
    name: z.string().trim().min(1).max(PARTNER_COMPANY_NAME_MAX_LENGTH),
    contactName: text(100),
    contactEmail: email,
    billingEmail: email,
    invoiceRegistrationNumber: z.string().trim().toUpperCase()
      .regex(/^(?:T\d{13})?$/).transform((value) => value || null),
    dispatchLicenseNumber: text(100),
    hasPrivacyMark: certification,
    hasIsms: certification,
    headOfficeAddress: text(500),
    businessDescription: text(4000),
    paymentTerms: text(500),
  }),
  z.object({
    section: z.literal('publication'),
    externalContentVisible: z.enum(['public', 'private']).transform((value) => value === 'public'),
  }),
  z.object({
    section: z.literal('nda'),
    ndaSigned: contractStatus,
    ndaSignedOn: signedOn,
    ndaDocumentUrl: documentUrl,
  }),
  z.object({
    section: z.literal('master'),
    masterAgreementSigned: contractStatus,
    masterAgreementSignedOn: signedOn,
    masterAgreementDocumentUrl: documentUrl,
  }),
]);
