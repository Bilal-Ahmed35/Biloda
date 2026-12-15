# BILODA — Database Schema & Migration Guide

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    profiles ||--o{ pins : creates
    profiles ||--o{ boards : owns
    profiles ||--o{ likes : gives
    profiles ||--o{ comments : writes
    profiles ||--o{ follows : follower
    profiles ||--o{ ai_plans : owns
    profiles ||--o{ pin_comparisons : owns

    boards ||--o{ board_pins : contains
    pins ||--o{ board_pins : saved_in
    pins ||--o{ likes : receives
    pins ||--o{ comments : has

    ai_plans ||--o{ plan_tasks : tracks
    boards ||--o{ ai_plans : inspires
```

---

## 2. Core Tables (10)

| Table | Purpose | Key Constraints |
| :--- | :--- | :--- |
| `profiles` | Public user profile synced from `auth.users` | PK `id` -> `auth.users(id) ON DELETE CASCADE`, `UNIQUE(username)` |
| `pins` | Visual discovery items (real & `is_demo`) | PK `id`, FK `user_id` -> `profiles(id) ON DELETE CASCADE`, GIN index on `tags` |
| `boards` | User collections (public or private) | PK `id`, FK `user_id` -> `profiles(id) ON DELETE CASCADE` |
| `board_pins` | Many-to-many join between `boards` & `pins` | `UNIQUE(board_id, pin_id)`, cascades on board/pin delete |
| `likes` | Pin likes | `UNIQUE(user_id, pin_id)`, cascades on user/pin delete |
| `comments` | Pin comments | FK `pin_id`, `user_id` with cascade delete |
| `follows` | User follow graph | `UNIQUE(follower_id, following_id)`, `CHECK (follower_id <> following_id)` |
| `ai_plans` | AI Idea-to-Action Planner projects | FK `user_id` cascade, `board_id` `ON DELETE SET NULL` |
| `plan_tasks` | Actionable tasks belonging to an `ai_plans` row | FK `plan_id` -> `ai_plans(id) ON DELETE CASCADE` |
| `pin_comparisons` | Saved 2–4 Pin Smart Comparisons | `CHECK (array_length(pin_ids, 1) BETWEEN 2 AND 4)` |

---

## 3. Row Level Security (RLS) Matrix

All 10 tables enable RLS in [0002_rls_policies.sql](file:///e:/Bilal/code/Projects/Biloda/supabase/migrations/0002_rls_policies.sql):

- **`profiles`:** Public `SELECT`; `INSERT`/`UPDATE` restricted to `auth.uid() = id`.
- **`pins`:** `SELECT` allowed when `is_private = false` or `auth.uid() = user_id`; mutations restricted to owner.
- **`boards`:** `SELECT` allowed when `is_private = false` or `auth.uid() = user_id`; mutations restricted to owner.
- **`board_pins`:** `SELECT` requires both parent `board` and target `pin` to be public or owned by `auth.uid()`. `INSERT`/`DELETE` restricted to board owner.
- **`likes` & `comments`:** Readable only when the target `pin` is accessible; mutations restricted to `auth.uid() = user_id`.
- **`follows`:** Public `SELECT`; `INSERT`/`DELETE` restricted to `auth.uid() = follower_id`.
- **`ai_plans` & `pin_comparisons`:** Strictly private (`auth.uid() = user_id` for all operations).
- **`plan_tasks`:** Authorized strictly through parent `ai_plans` ownership (`EXISTS (SELECT 1 FROM public.ai_plans ap WHERE ap.id = plan_tasks.plan_id AND ap.user_id = auth.uid())`).

---

## 4. Storage Buckets

Configured in [0003_storage_buckets.sql](file:///e:/Bilal/code/Projects/Biloda/supabase/migrations/0003_storage_buckets.sql):

| Bucket | Public | Size Limit | Allowed MIME Types | Access Rule |
| :--- | :--- | :--- | :--- | :--- |
| `pins` | Yes | 10 MB | `image/jpeg`, `png`, `webp`, `gif` | Public read; owner write/delete in `<auth.uid()>/` |
| `private-pins` | No | 10 MB | `image/jpeg`, `png`, `webp`, `gif` | Owner-only read/write/delete in `<auth.uid()>/` (signed URLs) |
| `avatars` | Yes | 5 MB | `image/jpeg`, `png`, `webp` | Public read; owner write/delete in `<auth.uid()>/` |

---

## 5. Applying & Rolling Back Migrations Safely

### Applying Migrations

**Option A — Supabase CLI:**
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

**Option B — Supabase Dashboard SQL Editor:**
Run the SQL files strictly in numeric order:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_storage_buckets.sql`

### Safe Rollback Procedure

1. **Before rolling back in production**, export/backup affected tables via `pg_dump` or Supabase Dashboard Backups.
2. **Rollback Storage policies (0003):** Drop the `storage.objects` policies created in `0003_storage_buckets.sql` (do not delete buckets containing user files unless intentionally purging).
3. **Rollback RLS policies (0002):** Drop policies on the 10 tables and/or run `ALTER TABLE public.<table> DISABLE ROW LEVEL SECURITY;` only in a maintenance window.
4. **Rollback Schema (0001):** Drop tables in reverse dependency order (`plan_tasks`, `ai_plans`, `pin_comparisons`, `follows`, `comments`, `likes`, `board_pins`, `boards`, `pins`, `profiles`), then drop `on_auth_user_created` trigger and `handle_new_user` / `set_updated_at` functions.

---

## 6. Security Audit Summary (Post-Phase 4)

- **RLS Enforcement:** Verified across all 10 tables in `0002_rls_policies.sql` and probed live against the configured Supabase project (`401` / PostgreSQL `42501` returned for unauthenticated `INSERT` attempts on `pins`, `boards`, `ai_plans`, and `plan_tasks`).
- **Storage `UPDATE` Hardening:** Added explicit `WITH CHECK` clauses on all `storage.objects FOR UPDATE` policies in [0003_storage_buckets.sql](file:///e:/Bilal/code/Projects/Biloda/supabase/migrations/0003_storage_buckets.sql) so object paths cannot be moved across user folder prefixes.
- **Service-Layer Update Validation:** Added `pinUpdateSchema` and `boardUpdateSchema` Zod validation to `pinService.updatePin` and `boardService.updateBoard`, and added `storageService.getSignedPinUrl` for refreshing short-lived signed URLs on `private-pins`.

---

## 7. Phase 6 Migration (`0004_ai_plans_metadata.sql`)

- **Additive Columns on `ai_plans`:** `difficulty` (`TEXT DEFAULT 'Moderate'`), `estimated_duration` (`TEXT`), `budget_notes` (`TEXT`).
- **Additive Columns on `plan_tasks`:** `estimated_duration` (`TEXT`).
- **Rollback:** `ALTER TABLE public.ai_plans DROP COLUMN IF EXISTS difficulty, DROP COLUMN IF EXISTS estimated_duration, DROP COLUMN IF EXISTS budget_notes;` and `ALTER TABLE public.plan_tasks DROP COLUMN IF EXISTS estimated_duration;`.
