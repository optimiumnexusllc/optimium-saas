import { asyncComponent } from '@optimium/webapp-core/utils/asyncComponent';

export const Documents = asyncComponent(() => import('./documents'));
