import plans from '../../backend/apps/finances/plans.json';
import type { Language } from './routes';

/** Prices in cents, from the file that creates them in Stripe */
export const formatPrice = (cents: number, currency: string, language: Language) =>
  new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-IE', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);

export const PLANS = {
  free: plans.free_plan,
  monthly: plans.monthly_plan,
  yearly: plans.yearly_plan,
};
