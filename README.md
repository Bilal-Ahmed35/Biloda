# BILODA — Discover. Save. Create.

**BILODA** is a Visual Discovery and Smart Planning Platform built as a Final Project for the *Software Construction and Development* course. It combines Pinterest-inspired visual discovery, Boards, and social interaction with two original AI-powered capabilities powered by Google Gemini:

1. **AI Idea-to-Action Planner** — Converts saved Pins into structured project plans with materials, shopping checklists, approximate budget estimates, timelines, and progress tracking.
2. **Smart Pin Comparison** — Compares 2–4 Pins side by side using multimodal Gemini analysis and priority-weighted recommendations.

---

## Technology Stack

- **Frontend:** React 18, Vite, TypeScript (strict), Tailwind CSS, React Router, Lucide React, Zod
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Authentication, Storage, Edge Functions)
- **AI Integration:** Google Gemini API via Supabase Edge Functions (server-side multimodal analysis + strict Zod JSON validation)
- **Testing & Quality:** Vitest, Testing Library, ESLint, Prettier

---

## Getting Started (Current Phase: Phase 6 AI Idea-to-Action Planner Complete)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Supabase project URL and anonymous key:

```bash
cp .env.example .env
```

> **Security Note:** Never place `GEMINI_API_KEY` or Supabase `service_role` keys in `.env` with a `VITE_` prefix. AI keys belong exclusively in Supabase Edge Function secrets.

### 3. Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm run format:check` | Verify Prettier formatting |
| `npm run test` | Run Vitest unit & integration tests |
| `npm run build` | Type-check and build production bundle |

---

## Project Documentation Roadmap

- `PROJECT_OVERVIEW.md` *(Phase 9)*
- `SYSTEM_ARCHITECTURE.md` *(Phase 9)*
- `DATABASE_SCHEMA.md` *(Completed — ER diagram, RLS matrix, Storage buckets, and migration rollback guide)*
- `DEVELOPMENT_ROADMAP.md` *(Phase 9)*
- `TESTING_DOCUMENTATION.md` *(Phase 8 / Phase 9)*
- `PROMPT_LOG.md` *(Continuously updated)*

---

## Edge Function Setup (Google Gemini API)

The AI Idea-to-Action Planner uses the `generate-ai-plan` Supabase Edge Function (`gemini-3.8-flash` by default).

1. **Set the Gemini API key as a Supabase Edge Function secret (never in `.env`):**
   ```bash
   npx supabase secrets set GEMINI_API_KEY=your-google-gemini-api-key
   ```
   *(Optional)* Override the model via `GEMINI_MODEL`:
   ```bash
   npx supabase secrets set GEMINI_MODEL=gemini-3.8-flash
   ```
2. **Deploy the Edge Function:**
   ```bash
   npx supabase functions deploy generate-ai-plan
   ```
3. **Apply Migration `0004_ai_plans_metadata.sql`:**
   Run `supabase/migrations/0004_ai_plans_metadata.sql` in the Supabase SQL Editor (or via `npx supabase db push`).
