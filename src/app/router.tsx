import { createBrowserRouter } from 'react-router-dom';
import { ROUTES } from '@/lib/constants';
import { ProtectedRoute } from '@/app/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { HomeFeedPage } from '@/pages/HomeFeedPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { SearchPage } from '@/pages/SearchPage';
import { PinDetailPage } from '@/pages/PinDetailPage';
import { PinFormPage } from '@/pages/PinFormPage';
import { SavedPinsPage } from '@/pages/SavedPinsPage';
import { BoardsPage } from '@/pages/BoardsPage';
import { BoardDetailPage } from '@/pages/BoardDetailPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { EditProfilePage } from '@/pages/EditProfilePage';
import { AIPlannerPage } from '@/pages/AIPlannerPage';
import { AIPlanDetailPage } from '@/pages/AIPlanDetailPage';
import { ComparePage } from '@/pages/ComparePage';
import { SavedComparisonsPage } from '@/pages/SavedComparisonsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: ROUTES.LANDING, element: <LandingPage /> },
  { path: ROUTES.LOGIN, element: <LoginPage /> },
  { path: ROUTES.SIGNUP, element: <SignupPage /> },
  { path: ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
  { path: ROUTES.EXPLORE, element: <ExplorePage /> },
  { path: ROUTES.SEARCH, element: <SearchPage /> },
  { path: ROUTES.PIN_DETAIL, element: <PinDetailPage /> },
  { path: ROUTES.PROFILE, element: <ProfilePage /> },

  /* Protected Application Routes */
  {
    path: ROUTES.HOME,
    element: (
      <ProtectedRoute>
        <HomeFeedPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.PIN_NEW,
    element: (
      <ProtectedRoute>
        <PinFormPage mode="create" />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.PIN_EDIT,
    element: (
      <ProtectedRoute>
        <PinFormPage mode="edit" />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.SAVED,
    element: (
      <ProtectedRoute>
        <SavedPinsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.BOARDS,
    element: (
      <ProtectedRoute>
        <BoardsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.BOARD_DETAIL,
    element: (
      <ProtectedRoute>
        <BoardDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.EDIT_PROFILE,
    element: (
      <ProtectedRoute>
        <EditProfilePage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.AI_PLANNER,
    element: (
      <ProtectedRoute>
        <AIPlannerPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.AI_PLAN_DETAIL,
    element: (
      <ProtectedRoute>
        <AIPlanDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.COMPARE,
    element: (
      <ProtectedRoute>
        <ComparePage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.SAVED_COMPARISONS,
    element: (
      <ProtectedRoute>
        <SavedComparisonsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.SETTINGS,
    element: (
      <ProtectedRoute>
        <SettingsPage />
      </ProtectedRoute>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
]);
