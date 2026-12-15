import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
  getSupabaseClient: () => {
    throw new Error('Mocked unconfigured Supabase for UI demo test');
  },
}));

import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { DemoStateProvider } from '@/context/DemoStateContext';
import { LandingPage } from '@/pages/LandingPage';
import { HomeFeedPage } from '@/pages/HomeFeedPage';
import { AIPlannerPage } from '@/pages/AIPlannerPage';
import { SearchPage } from '@/pages/SearchPage';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <ToastProvider>
          <DemoStateProvider>{ui}</DemoStateProvider>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 3 UI & interactive pages', () => {
  it('renders LandingPage with BILODA branding and navigation CTAs', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getAllByText('BILODA').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Browse Home Feed/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Idea-to-Action Planner/i)).toBeInTheDocument();
    expect(screen.getByText(/Smart Pin Comparison/i)).toBeInTheDocument();
  });

  it('renders HomeFeedPage masonry pins and filters by category', async () => {
    renderWithProviders(<HomeFeedPage />);
    expect(
      screen.getByText('Warm Japandi Bedroom with Oak Platform & Linen'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fashion' }));
    expect(
      await screen.findByText('Autumn Tailored Trench & Monochromatic Knitwear'),
    ).toBeInTheDocument();
  });

  it('filters SearchPage results and shows empty state for unmatched query', () => {
    renderWithProviders(<SearchPage />, ['/search?q=nonexistentxyz123']);
    expect(screen.getByText('No matching Pins found')).toBeInTheDocument();
  });

  it('shows configuration error on AIPlannerPage when Supabase/Gemini is unconfigured without fake AI output', async () => {
    renderWithProviders(<AIPlannerPage />);
    fireEvent.click(
      screen.getByRole('button', { name: /Warm Japandi Bedroom with Oak Platform & Linen/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Generate AI Action Plan/i }));
    expect(
      await screen.findByText(/GEMINI_API_KEY/i),
    ).toBeInTheDocument();
  });
});
