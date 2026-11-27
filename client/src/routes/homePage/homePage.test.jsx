import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './homePage';
import { AuthContext } from '../../context/AuthContext';
import apiRequest from '../../lib/apiRequest';

vi.mock('../../lib/apiRequest', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('react-countup', () => ({
  default: ({ end, className }) => <span className={className}>{end}</span>,
}));

vi.mock('../../components/searchBar/SearchBar', () => ({
  default: () => <div data-testid="search-bar" />,
}));

vi.mock('../../components/footer/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));

vi.mock('../../components/list/List', () => ({
  default: () => <div data-testid="list" />,
}));

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('HomePage live statistics', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('renders live stats from /posts/stats and updates when refreshed on window focus', async () => {
    let statsCall = 0;
    apiRequest.get.mockImplementation((url) => {
      if (url === '/posts/stats') {
        statsCall += 1;
        if (statsCall === 1) {
          return Promise.resolve({
            data: { registeredUsers: 7, citiesCovered: 2, propertiesListed: 4 },
          });
        }
        return Promise.resolve({
          data: { registeredUsers: 8, citiesCovered: 3, propertiesListed: 5 },
        });
      }
      return Promise.resolve({ data: [] });
    });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthContext.Provider value={{ currentUser: null }}>
            <HomePage />
          </AuthContext.Provider>
        </MemoryRouter>
      );
      await flushPromises();
    });

    expect(container.textContent).toContain('Trusted by 7 registered users');
    expect(container.textContent).toContain('7Registered Users');
    expect(container.textContent).toContain('2Cities Covered');
    expect(container.textContent).toContain('4Properties Listed');

    // Simulate an update in the backend and user returning focus to the page
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
      await flushPromises();
    });

    expect(container.textContent).toContain('Trusted by 8 registered users');
    expect(container.textContent).toContain('8Registered Users');
    expect(container.textContent).toContain('3Cities Covered');
    expect(container.textContent).toContain('5Properties Listed');
  });
});
