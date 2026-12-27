import { SubscriptionPlanName } from '@optimium/webapp-api-client/api/subscription/types';
import { subscriptionPlanFactory } from '@optimium/webapp-api-client/tests/factories';

import { useSubscriptionPlanDetails } from '..';
import { renderHook } from '../../../tests/utils/rendering';

const plan = subscriptionPlanFactory({
  unitAmount: 250,
  product: {
    name: SubscriptionPlanName.MONTHLY,
  },
});

describe('useSubscriptionPlanDetails: Hook', () => {
  const render = () => renderHook(() => useSubscriptionPlanDetails(plan));

  it('should return plan price in its own currency', async () => {
    const { result, waitForApolloMocks } = render();
    await waitForApolloMocks();
    expect(result.current?.price).toBe(2.5);
    expect(result.current?.formattedPrice).toBe('€2.50');
  });

  it('should return plan display name', async () => {
    const { result, waitForApolloMocks } = render();
    await waitForApolloMocks();
    expect(result.current?.name).toBe('Monthly');
  });
});
