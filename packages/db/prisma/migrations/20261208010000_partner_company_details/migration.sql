ALTER TABLE partner_companies
  ADD COLUMN invoice_registration_number TEXT,
  ADD COLUMN dispatch_license_number TEXT,
  ADD COLUMN has_privacy_mark BOOLEAN,
  ADD COLUMN has_isms BOOLEAN,
  ADD COLUMN head_office_address TEXT,
  ADD COLUMN business_description TEXT,
  ADD COLUMN payment_terms TEXT,
  ADD COLUMN nda_signed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN nda_signed_on DATE,
  ADD COLUMN nda_document_url TEXT,
  ADD COLUMN master_agreement_signed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN master_agreement_signed_on DATE,
  ADD COLUMN master_agreement_document_url TEXT;
