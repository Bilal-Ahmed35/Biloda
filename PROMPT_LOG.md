# BILODA — Prompt & Development Log

This document records the development phases, key prompts, architectural decisions, and changes made throughout the construction of **BILODA**.

---

## Phase 1: Planning and Architecture

- **Date:** 2026-12-09
- **Purpose:** Inspect the workspace and design the complete system architecture, folder structure, 10-table PostgreSQL schema with RLS, 20-page route map, component hierarchy, and credential requirements.
- **Architectural Refinements Approved Before Implementation:**
  1. Strengthen `plan_tasks` RLS policies to authorize access strictly through parent `ai_plans.user_id = auth.uid()`.
  2. Enforce strict privacy on private Boards (`is_private = true`) so neither `board_pins` nor private Pin/Storage content is exposed to unauthorized users.
  3. Pass actual Pin image context (server-side fetched/validated multimodal inputs) to Google Gemini in Edge Functions rather than relying solely on text metadata.
  4. Validate all AI-generated JSON responses with strict Zod schemas before saving to PostgreSQL.
  5. Include automated tests for authentication, ownership boundaries, private Boards, storage permissions, AI validation, and core user workflows.
  6. Keep all database migrations version-controlled in `supabase/migrations/` with documented apply and rollback procedures.
  7. Clearly distinguish realistic demo data (`is_demo`) from real user-generated data.

---

## Phase 2: Project Setup

- **Date:** 2026-12-09
- **Purpose:** Initialize the React + Vite + TypeScript project, configure Tailwind CSS design tokens, ESLint, Prettier, React Router, Vitest, Supabase client, and initial folder structure.
- **Key Files Created:**
  - Tooling & Config: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`
  - Core App & Tokens: `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`, `src/app/router.tsx`, `src/lib/constants.ts`, `src/lib/errors.ts`, `src/lib/supabase.ts`, `src/types/common.ts`, `src/types/database.ts`
  - Initial UI Shell & Tests: `src/components/layout/Logo.tsx`, `src/pages/SetupPlaceholderPage.tsx`, `tests/setup.ts`, `tests/unit/constants.test.ts`

---

## Phase 3: UI Development

- **Date:** 2026-12-09
- **Purpose:** Build the complete Pinterest-inspired responsive frontend UI with realistic demo data (`is_demo: true`), interactive local state (`DemoStateContext`), and all 20 application pages.
- **Key Highlights:**
  - **Pinterest-Style Layout:** Slim desktop icon `Sidebar`, sticky `Navbar` with pill search bar and live suggestions dropdown, `MobileNav` bottom bar, and responsive multi-column `MasonryGrid` with rounded `PinCard` hover overlays and Save/Like controls.
  - **Core Pages Implemented:** `LandingPage`, `LoginPage`, `SignupPage`, `ResetPasswordPage`, `HomeFeedPage`, `ExplorePage`, `SearchPage`, `PinDetailPage`, `PinFormPage` (Create/Edit), `SavedPinsPage`, `BoardsPage`, `BoardDetailPage`, `ProfilePage`, `EditProfilePage`, `SettingsPage`, `NotFoundPage`.
  - **Innovative Feature Interfaces:** `AIPlannerPage` / `AIPlanDetailPage` and `ComparePage` / `SavedComparisonsPage` with interactive Pin selection, manual checklist & progress tracker, side-by-side extracted Pin matrix, and honest Phase 6–7 Gemini Edge Function notices (no fake AI output).
  - **Verification:** Added UI component/page tests in `tests/unit/ui.test.tsx`; verified `typecheck`, `lint`, `test`, and `build`.

---

## Phase 4: Backend Development

- **Date:** 2026-12-09
- **Purpose:** Implement Supabase PostgreSQL schema migrations, strict RLS policies, Storage buckets, Supabase Authentication (`AuthContext`, `ProtectedRoute`), Zod input/file validation, and typed service layer.
- **Key Files Created/Updated:**
  - Migrations & Docs: `supabase/migrations/0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_storage_buckets.sql`, `supabase/seed.sql`, `supabase/config.toml`, `DATABASE_SCHEMA.md`
  - Validation & Services: `src/lib/validators.ts`, `src/services/auth.service.ts`, `src/services/profile.service.ts`, `src/services/pin.service.ts`, `src/services/board.service.ts`, `src/services/social.service.ts`, `src/services/storage.service.ts`
  - Auth Integration: `src/context/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/app/ProtectedRoute.tsx`, `src/app/router.tsx`, `src/App.tsx`, `src/pages/LoginPage.tsx`, `src/pages/SignupPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/components/layout/Navbar.tsx`
  - Tests: `tests/unit/validators.test.ts`, `tests/unit/rlsMigrations.test.ts`, `tests/unit/services.test.ts`, `tests/unit/authContext.test.tsx`

---

## Phase 4 Security & Integration Audit

- **Date:** 2026-12-10
- **Purpose:** Audit SQL migrations, RLS policies, Storage permissions, service-layer validation, and live Supabase connectivity before Phase 5.
- **Findings & Fixes Applied:**
  1. Added explicit `WITH CHECK` clauses to all `storage.objects FOR UPDATE` policies in `supabase/migrations/0003_storage_buckets.sql`.
  2. Added `pinUpdateSchema` and `boardUpdateSchema` Zod validation to `pinService.updatePin` and `boardService.updateBoard`.
  3. Added `storageService.getSignedPinUrl()` for refreshing signed URLs on private Pin images.
  4. Verified live Supabase project connectivity: all 10 tables exist and unauthenticated `INSERT`s are rejected by RLS (`401` / `42501`).

---

## Phase 5: Core Functionality

- **Date:** 2026-12-10
- **Purpose:** Connect all core BILODA workflows (Home Feed, Explore, Search, Pin CRUD + Supabase Storage, Boards CRUD + Save/Remove, Likes, Comments, Follow/Unfollow, User Profiles & Avatar upload) to live Supabase services.
- **Key Highlights:**
  - Upgraded `pinService`, `boardService`, `socialService`, and `storageService` with relational creator/count queries, search suggestions, duplicate-safe likes/saves, and `private://` marker + `getSignedPinUrl()` resolution so expiring signed URLs are never persisted in PostgreSQL.
  - Wired `HomeFeedPage` (with pagination), `ExplorePage`, `SearchPage`, `Navbar` (live debounced suggestions), `PinDetailPage`, `PinFormPage`, `SavedPinsPage`, `BoardsPage`, `BoardDetailPage`, `ProfilePage`, `EditProfilePage`, `SettingsPage`, `PinCard`, `SaveToBoardModal`, and `CommentSection`.
  - Kept demo data strictly separated (`isSupabaseConfigured` gate) so authenticated users interact exclusively with live Supabase data.
  - Added `tests/unit/phase5Services.test.ts` and verified `typecheck`, `lint`, `test`, and `build`.

---

## Phase 6: AI Idea-to-Action Planner

- **Date:** 2026-12-10
- **Purpose:** Implement the full AI Idea-to-Action Planner using Google Gemini (`gemini-3.8-flash`) via a secure Supabase Edge Function (`generate-ai-plan`), multimodal Pin image context, strict Zod validation, and persistent plan/task management in `ai_plans` and `plan_tasks`.
- **Key Files Created/Updated:**
  - Migration & Docs: `supabase/migrations/0004_ai_plans_metadata.sql`, `DATABASE_SCHEMA.md`, `README.md`
  - Edge Function: `supabase/functions/_shared/cors.ts`, `supabase/functions/_shared/gemini.ts`, `supabase/functions/generate-ai-plan/index.ts`
  - Schemas, Services & Pages: `src/lib/aiPlanSchema.ts`, `src/services/aiPlan.service.ts`, `src/pages/AIPlannerPage.tsx`, `src/pages/AIPlanDetailPage.tsx`
  - Tests: `tests/unit/aiPlanner.test.ts`, `tests/unit/ui.test.tsx`
