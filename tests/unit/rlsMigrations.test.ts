import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = path.resolve(__dirname, '../../supabase/migrations');
const schemaSql = fs.readFileSync(path.join(migrationsDir, '0001_initial_schema.sql'), 'utf8');
const rlsSql = fs.readFileSync(path.join(migrationsDir, '0002_rls_policies.sql'), 'utf8');
const storageSql = fs.readFileSync(
  path.join(migrationsDir, '0003_storage_buckets.sql'),
  'utf8',
);

const REQUIRED_TABLES = [
  'profiles',
  'pins',
  'boards',
  'board_pins',
  'likes',
  'comments',
  'follows',
  'ai_plans',
  'plan_tasks',
  'pin_comparisons',
];

describe('SQL migrations, RLS policies & Storage permissions', () => {
  it('defines all 10 required tables and profile signup trigger', () => {
    for (const table of REQUIRED_TABLES) {
      expect(schemaSql).toContain(`CREATE TABLE public.${table}`);
    }
    expect(schemaSql).toContain('CREATE TRIGGER on_auth_user_created');
    expect(schemaSql).toContain('is_demo BOOLEAN NOT NULL DEFAULT FALSE');
  });

  it('enables RLS on every table and authorizes plan_tasks via parent ai_plans', () => {
    for (const table of REQUIRED_TABLES) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }

    expect(rlsSql).toMatch(
      /FROM public\.ai_plans ap[\s\S]*ap\.id = plan_tasks\.plan_id[\s\S]*ap\.user_id = auth\.uid\(\)/,
    );
  });

  it('protects private boards and private pins in board_pins RLS policies', () => {
    expect(rlsSql).toMatch(
      /FROM public\.boards b[\s\S]*b\.is_private = false OR b\.user_id = auth\.uid\(\)/,
    );
    expect(rlsSql).toMatch(
      /FROM public\.pins p[\s\S]*p\.is_private = false OR p\.user_id = auth\.uid\(\)/,
    );
  });

  it('configures public pins, private-pins, and avatars storage buckets with owner folder RLS', () => {
    expect(storageSql).toContain("'pins'");
    expect(storageSql).toContain("'private-pins'");
    expect(storageSql).toContain("'avatars'");
    expect(storageSql).toContain("auth.uid()::text = (storage.foldername(name))[1]");
  });
});
