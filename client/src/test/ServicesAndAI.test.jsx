import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ServicesPage from '../pages/ServicesPage.jsx';
import CreateRequestPage from '../pages/CreateRequestPage.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import * as AuthContextModule from '../context/AuthContext.jsx';
import api from '../services/api.js';

describe('Services & AI Request UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { _id: 'u1', name: 'Jane', role: 'customer' },
      loading: false,
    });
  });

  it('renders services fetched from the API', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        data: {
          services: [
            {
              _id: 'svc-1',
              name: 'AC Repair',
              category: 'Home Appliance Repair',
              description: 'Fix cooling issues quickly.',
              price: 85,
              durationMinutes: 60,
            },
          ],
        },
      },
    });

    render(
      <MemoryRouter>
        <ServicesPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('AC Repair')).toBeInTheDocument();
    expect(screen.getByText('85')).toBeInTheDocument();
    expect(screen.getByText(/60\s*mins/)).toBeInTheDocument();
  });

  it('submits an AI request and displays recommended services', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'post').mockResolvedValue({
      data: {
        data: {
          request: { _id: 'req-1' },
          analysis: {
            aiAvailable: true,
            category: 'Home Appliance Repair',
            priority: 'medium',
            summary: 'Customer needs air conditioner repair.',
            suggestedServices: [
              {
                serviceId: 'svc-1',
                serviceName: 'AC Repair',
                price: 85,
                reason: 'Air conditioner is not cooling properly.',
              },
            ],
          },
        },
      },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <CreateRequestPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.type(
      screen.getByLabelText(/describe your problem/i),
      'My air conditioner is not cooling properly.'
    );
    await user.click(screen.getByRole('button', { name: /analyze & get recommendations/i }));

    await waitFor(() => {
      expect(screen.getByText('AI Classification Result')).toBeInTheDocument();
      expect(screen.getByText('AC Repair')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /book this service/i })).toBeInTheDocument();
    });
  });
});
