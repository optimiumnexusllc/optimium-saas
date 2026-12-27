import { ENV } from '@optimium/webapp-core/config/env';
import { screen, waitFor } from '@testing-library/react';

import { render } from '../../../../tests/utils/rendering';
import { LegalPage } from '../legalPage.component';

describe('LegalPage: Component', () => {
  const { location } = window;
  const replace = jest.fn();

  beforeEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: { ...location, replace } });
  });
  afterEach(() => {
    ENV.WEBSITE_URL = '';
    Object.defineProperty(window, 'location', { configurable: true, value: location });
  });

  it('shows the page of the app without a website', async () => {
    render(<LegalPage page="privacy" fallback={<p>In the app</p>} />);

    expect(await screen.findByText('In the app')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('goes to the website when there is one', async () => {
    ENV.WEBSITE_URL = 'https://example.org';
    render(<LegalPage page="terms" fallback={<p>In the app</p>} />);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('https://example.org/en/terms'));
    expect(screen.queryByText('In the app')).not.toBeInTheDocument();
  });
});
