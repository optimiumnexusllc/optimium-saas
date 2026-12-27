/**
 * What only you can fill in. Every empty value that the law requires is shown as "to be completed" in the legal pages,
 * and `pnpm nx run website:build` lists them.
 */
export const company = {
  /** Registered name, e.g. "Dupont SAS" */
  name: '',
  /** e.g. "Société par actions simplifiée au capital de 1 000 €" */
  legalForm: '',
  address: '',
  /** e.g. "RCS Paris 123 456 789" */
  registration: '',
  vatNumber: '',
  /** The person responsible for the published content */
  publisher: '',
  email: '',
  phone: '',
};

/** The company that hosts your server: name, address and phone number are required in France. */
export const host = {
  name: '',
  address: '',
  phone: '',
};

/** Courts that settle disputes with professional customers, e.g. "Paris" */
export const court = '';

/** Date of the last change to the legal pages: change it with their text. */
export const legalUpdatedAt = '2026-12-27';
