import { useQuery } from '@apollo/client/react';
import { ResultOf } from '@graphql-typed-document-node/core';
import { SubscriptionPlanName } from '@optimium/webapp-api-client/api/subscription/types';
import { useCurrentTenant } from '@optimium/webapp-tenants/providers';
import { useIntl } from 'react-intl';

import { ActiveSubscriptionDetailsContextType } from '../../components/activeSubscriptionContext';
import { stripeSubscriptionQuery } from '../../components/stripe';
import { SUBSRIPTION_PRICE_ITEM_FRAGMENT } from '../../routes/editSubscription/subscriptionPlans';

export const useSubscriptionPlanDisplayName = (productName: SubscriptionPlanName) => {
  const intl = useIntl();

  const planDisplayNames: Record<SubscriptionPlanName, string> = {
    [SubscriptionPlanName.FREE]: intl.formatMessage({
      id: 'Subscription plan display name / Free',
      defaultMessage: 'Free',
    }),
    [SubscriptionPlanName.MONTHLY]: intl.formatMessage({
      id: 'Subscription plan display name / Monthly',
      defaultMessage: 'Monthly',
    }),
    [SubscriptionPlanName.YEARLY]: intl.formatMessage({
      id: 'Subscription plan display name / Yearly',
      defaultMessage: 'Yearly',
    }),
  };

  return planDisplayNames[productName] ?? '';
};

export const useSubscriptionPlanDetails = (plan?: ResultOf<typeof SUBSRIPTION_PRICE_ITEM_FRAGMENT>) => {
  const intl = useIntl();

  // Describe what your own plans include. PAID_PERMISSIONS in apps/finances/constants.py applies it, and the website
  // (packages/website/src/content) announces it
  const members = intl.formatMessage({
    id: 'Subscription plan feature / Members',
    defaultMessage: 'Invite your whole team',
  });
  const security = intl.formatMessage({
    id: 'Subscription plan feature / Security',
    defaultMessage: 'Two-factor authentication and passkeys',
  });
  const api = intl.formatMessage({ id: 'Subscription plan feature / API', defaultMessage: 'API keys and webhooks' });
  const sso = intl.formatMessage({
    id: 'Subscription plan feature / SSO',
    defaultMessage: 'Single sign-on and activity log',
  });

  const planDisplayName = useSubscriptionPlanDisplayName(plan?.product?.name as SubscriptionPlanName);

  const planFeaturesList: Record<SubscriptionPlanName, Array<string>> = {
    [SubscriptionPlanName.FREE]: [members, security],
    [SubscriptionPlanName.MONTHLY]: [members, security, api, sso],
    [SubscriptionPlanName.YEARLY]: [members, security, api, sso],
  };

  return plan
    ? {
        name: planDisplayName,
        features: planFeaturesList[plan.product?.name as SubscriptionPlanName],
        price: (plan.unitAmount ?? 0) / 100,
        formattedPrice: intl.formatNumber((plan.unitAmount ?? 0) / 100, {
          style: 'currency',
          currency: plan.currency || 'eur',
          trailingZeroDisplay: 'stripIfInteger',
        }),
        // Not from the name shown, which is translated
        isMonthly: plan.product.name === SubscriptionPlanName.MONTHLY,
        isYearly: plan.product.name === SubscriptionPlanName.YEARLY,
        isFree: plan.product.name === SubscriptionPlanName.FREE,
      }
    : {};
};

export const useActiveSubscriptionQueryLoader = (): ActiveSubscriptionDetailsContextType => {
  const { data: currentTenant } = useCurrentTenant();

  const { data } = useQuery(stripeSubscriptionQuery, {
    nextFetchPolicy: 'cache-and-network',
    variables: {
      tenantId: currentTenant?.id ?? '',
    },
    skip: !currentTenant?.id,
  });

  return {
    allPaymentMethods: data?.allPaymentMethods,
    activeSubscription: data?.activeSubscription,
  };
};
