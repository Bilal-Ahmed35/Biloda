export const APP_NAME = 'BILODA';
export const APP_TAGLINE = 'Discover. Save. Create.';

export const PIN_CATEGORIES = [
  'Interior Design',
  'Fashion',
  'Architecture',
  'Travel',
  'Food',
  'Photography',
  'Art',
  'Technology',
  'Lifestyle',
  'DIY Projects',
] as const;

export type PinCategory = (typeof PIN_CATEGORIES)[number];

export const SUPPORTED_CURRENCIES = [
  { code: 'PKR', symbol: 'Rs', label: 'PKR (Rs)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]['code'];

export const COMPARISON_PRIORITIES = [
  { value: 'lowest_cost', label: 'Lowest estimated cost' },
  { value: 'best_appearance', label: 'Best appearance' },
  { value: 'most_practical', label: 'Most practical design' },
  { value: 'easiest_implementation', label: 'Easiest implementation' },
] as const;

export type ComparisonPriority = (typeof COMPARISON_PRIORITIES)[number]['value'];

export const ROUTES = {
  LANDING: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  RESET_PASSWORD: '/reset-password',
  HOME: '/home',
  EXPLORE: '/explore',
  SEARCH: '/search',
  PIN_NEW: '/pin/new',
  PIN_DETAIL: '/pin/:id',
  PIN_EDIT: '/pin/:id/edit',
  SAVED: '/saved',
  BOARDS: '/boards',
  BOARD_DETAIL: '/boards/:id',
  PROFILE: '/profile/:username',
  EDIT_PROFILE: '/settings/profile',
  AI_PLANNER: '/ai-planner',
  AI_PLAN_DETAIL: '/ai-planner/:id',
  COMPARE: '/compare',
  SAVED_COMPARISONS: '/comparisons',
  SETTINGS: '/settings',
} as const;
