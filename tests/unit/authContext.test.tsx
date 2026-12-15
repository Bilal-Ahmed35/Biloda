import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { AuthContext, type AuthContextValue } from '@/context/AuthContext';
import { ProtectedRoute } from '@/app/ProtectedRoute';

function renderProtected(authOverrides: Partial<AuthContextValue>) {
  const value: AuthContextValue = {
    user: null,
    session: null,
    profile: null,
    isLoading: false,
    authError: null,
    isConfigured: true,
    signOut: async () => {},
    refreshProfile: async () => {},
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/boards']}>
        <Routes>
          <Route
            path="/boards"
            element={
              <ProtectedRoute>
                <div>Private Boards Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute & AuthContext integration', () => {
  it('redirects unauthenticated users to /login when Supabase is configured', () => {
    renderProtected({ user: null, isConfigured: true, isLoading: false });
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('shows loading state while verifying session', () => {
    renderProtected({ user: null, isConfigured: true, isLoading: true });
    expect(screen.getByText(/Verifying session/i)).toBeInTheDocument();
  });

  it('renders protected content for authenticated users', () => {
    renderProtected({
      user: { id: 'user-1' } as AuthContextValue['user'],
      isConfigured: true,
      isLoading: false,
    });
    expect(screen.getByText('Private Boards Content')).toBeInTheDocument();
  });
});
