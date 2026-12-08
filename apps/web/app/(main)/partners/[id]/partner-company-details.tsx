import type { ReactNode } from 'react';
import { t, type MessageKey } from '@ses/i18n';
import { Card, Input, Select, Textarea } from '@ses/ui';
import type { PartnerDirectoryCompany } from '../../../../lib/partner-companies/directory';
import { PARTNER_COMPANY_NAME_MAX_LENGTH } from '../../../../lib/partner-companies/schemas';
import { savePartnerDirectoryPreferences } from './actions';
import { PartnerDetailForm } from './partner-detail-form';

type Props = { readonly company: PartnerDirectoryCompany; readonly canManage: boolean };

const basicFields = [
  { name: 'name', label: 'partners.directory.company', max: PARTNER_COMPANY_NAME_MAX_LENGTH, required: true },
  { name: 'contactName', label: 'partners.directory.representative', max: 100 },
  { name: 'contactEmail', label: 'partners.directory.distribution', max: 254, type: 'email' },
  { name: 'billingEmail', label: 'partners.directory.billing', max: 254, type: 'email' },
  { name: 'invoiceRegistrationNumber', label: 'partners.directory.invoiceRegistrationNumber', max: 14 },
  { name: 'headOfficeAddress', label: 'partners.directory.headOfficeAddress', max: 500 },
  { name: 'businessDescription', label: 'partners.directory.businessDescription', max: 4000 },
  { name: 'paymentTerms', label: 'partners.directory.paymentTerms', max: 500 },
] as const satisfies readonly {
  name: keyof PartnerDirectoryCompany; label: MessageKey; max: number; required?: boolean; type?: string;
}[];

const certificationFields = ['hasPrivacyMark', 'hasIsms'] as const;
const none = () => t('partnerCompanies.value.none');

function DetailAccordion({ title, initiallyOpen, children }: {
  readonly title: string; readonly initiallyOpen?: boolean; readonly children: ReactNode;
}) {
  return (
    <Card>
      <details open={initiallyOpen}>
        <summary className="min-h-11 cursor-pointer px-4 py-3 text-row font-medium">{title}</summary>
        <div className="border-t border-border px-4 py-4">{children}</div>
      </details>
    </Card>
  );
}

function FieldValue({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-cell text-fg-muted">{label}</dt>
      <dd className="whitespace-pre-wrap wrap-anywhere text-row text-fg">{children}</dd>
    </div>
  );
}

function CertificationSelect({ name, value }: { readonly name: string; readonly value: boolean | null }) {
  return (
    <label className="flex flex-col gap-1 text-cell">
      {t(name === 'hasPrivacyMark' ? 'partners.directory.hasPrivacyMark' : 'partners.directory.hasIsms')}
      <Select name={name} className="min-h-11" defaultValue={value === null ? 'unset' : value ? 'yes' : 'no'}>
        <option value="unset">{none()}</option>
        <option value="yes">{t('partners.directory.certified')}</option>
        <option value="no">{t('partners.directory.notCertified')}</option>
      </Select>
    </label>
  );
}

export function PartnerCompanyBasics({ company, canManage }: Props) {
  return (
    <DetailAccordion title={t('partners.directory.basics')} initiallyOpen>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {basicFields.map(({ name, label }) => (
          <FieldValue key={name} label={t(label)}>{company[name] ?? none()}</FieldValue>
        ))}
        <div className="flex flex-col gap-2 sm:col-span-2 xl:col-span-3">
          <dt className="text-row font-semibold">{t('partners.directory.licenses')}</dt>
          <dd>
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <FieldValue label={t('partners.directory.dispatchLicenseNumber')}>{company.dispatchLicenseNumber ?? none()}</FieldValue>
              {certificationFields.map((name) => (
                <FieldValue key={name} label={t(`partners.directory.${name}`)}>
                  {company[name] === null ? none() : t(company[name] ? 'partners.directory.certified' : 'partners.directory.notCertified')}
                </FieldValue>
              ))}
            </dl>
          </dd>
        </div>
      </dl>
      {canManage && (
        <details className="mt-4 border-t border-border pt-3">
          <summary className="min-h-11 cursor-pointer py-2 text-row font-medium">{t('partners.directory.editBasics')}</summary>
          <PartnerDetailForm saveAction={savePartnerDirectoryPreferences.bind(null, company.id)} section="basic">
            <div className="grid gap-3 sm:grid-cols-2">
              {basicFields.map((field) => (
                <label key={field.name} className="flex flex-col gap-1 text-cell">
                  {t(field.label)}
                  {field.name === 'businessDescription'
                    ? <Textarea name={field.name} defaultValue={company[field.name] ?? ''} maxLength={field.max} rows={3} />
                    : <Input name={field.name} defaultValue={company[field.name] ?? ''} maxLength={field.max}
                        type={'type' in field ? field.type : undefined} required={'required' in field} className="min-h-11" />}
                </label>
              ))}
            </div>
            <fieldset className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <legend className="mb-2 text-row font-semibold">{t('partners.directory.licenses')}</legend>
              <label className="flex flex-col gap-1 text-cell">
                {t('partners.directory.dispatchLicenseNumber')}
                <Input name="dispatchLicenseNumber" defaultValue={company.dispatchLicenseNumber ?? ''} maxLength={100} className="min-h-11" />
              </label>
              {certificationFields.map((name) => <CertificationSelect key={name} name={name} value={company[name]} />)}
            </fieldset>
          </PartnerDetailForm>
        </details>
      )}
    </DetailAccordion>
  );
}

function ContractStatus({ company, canManage, section }: Props & { readonly section: 'nda' | 'master' }) {
  const nda = section === 'nda';
  const title = t(nda ? 'partners.directory.nda' : 'partners.directory.masterAgreement');
  const signed = nda ? company.ndaSigned : company.masterAgreementSigned;
  const date = (nda ? company.ndaSignedOn : company.masterAgreementSignedOn)?.toISOString().slice(0, 10);
  const url = nda ? company.ndaDocumentUrl : company.masterAgreementDocumentUrl;
  const documentFieldId = nda ? 'partner-nda-document-url' : 'partner-master-document-url';
  const statusLabel = t(signed ? 'partners.directory.signed' : 'partners.directory.unsigned');

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 className="text-cell font-medium">{title}</h3>
      {canManage ? (
        <PartnerDetailForm saveAction={savePartnerDirectoryPreferences.bind(null, company.id)} section={section}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <label className="flex flex-col gap-1 text-cell">
              {t('partners.directory.status')}
              <Select name={nda ? 'ndaSigned' : 'masterAgreementSigned'} defaultValue={signed ? 'signed' : 'unsigned'} className="min-h-11">
                <option value="signed">{t('partners.directory.signed')}</option>
                <option value="unsigned">{t('partners.directory.unsigned')}</option>
              </Select>
            </label>
            <label className="flex flex-col gap-1 text-cell">
              {t('partners.directory.signedOn')}
              <Input type="date" name={nda ? 'ndaSignedOn' : 'masterAgreementSignedOn'} defaultValue={date} className="min-h-11" />
            </label>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-cell">
                <label htmlFor={documentFieldId}>{t('partners.directory.documentUrl')}</label>
                {url && <DocumentLink url={url} />}
              </div>
              <Input id={documentFieldId} type="url" name={nda ? 'ndaDocumentUrl' : 'masterAgreementDocumentUrl'}
                defaultValue={url ?? ''} maxLength={2048} className="min-h-11" />
            </div>
          </div>
        </PartnerDetailForm>
      ) : (
        <dl className="grid gap-3 sm:grid-cols-3">
          <FieldValue label={t('partners.directory.status')}>{statusLabel}</FieldValue>
          <FieldValue label={t('partners.directory.signedOn')}>{date ?? none()}</FieldValue>
          <div className="flex flex-wrap content-start items-baseline gap-x-2 gap-y-1 text-cell">
            <dt className="text-fg-muted">{t('partners.directory.documentUrl')}</dt>
            <dd>{url ? <DocumentLink url={url} /> : none()}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

function DocumentLink({ url }: { readonly url: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" className="text-cell text-brand underline">
    {t('partners.directory.openDocument')}
  </a>;
}

export function PartnerCompanyStatuses({ company, canManage }: Props) {
  return (
    <DetailAccordion title={t('partners.directory.statusManagement')}>
      <div className="flex flex-col gap-4">
        {canManage ? (
          <PartnerDetailForm saveAction={savePartnerDirectoryPreferences.bind(null, company.id)} section="publication">
            <label className="flex flex-col gap-1 text-cell sm:self-start">
              {t('partners.directory.publication')}
              <Select name="externalContentVisible" defaultValue={company.externalContentVisible ? 'public' : 'private'} className="min-h-11">
                <option value="public">{t('partners.directory.public')}</option>
                <option value="private">{t('partners.directory.private')}</option>
              </Select>
            </label>
          </PartnerDetailForm>
        ) : (
          <dl>
            <FieldValue label={t('partners.directory.publication')}>
              {t(company.externalContentVisible ? 'partners.directory.public' : 'partners.directory.private')}
            </FieldValue>
          </dl>
        )}
        <ContractStatus company={company} canManage={canManage} section="nda" />
        <ContractStatus company={company} canManage={canManage} section="master" />
      </div>
    </DetailAccordion>
  );
}
